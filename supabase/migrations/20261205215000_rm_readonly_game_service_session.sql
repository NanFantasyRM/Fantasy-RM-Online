create table bot_private.rm_game_service_sessions (
  session_id uuid primary key,
  bot text not null references bot_private.rm_automation_bots(bot),
  user_id uuid not null,
  credential_digest bytea not null,
  opened_at timestamptz not null default clock_timestamp(),
  expires_at timestamptz not null,
  closed_at timestamptz
);
create table bot_private.rm_game_service_actions (
  id bigint generated always as identity primary key,
  session_id uuid not null references bot_private.rm_game_service_sessions(session_id),
  action text not null,
  happened_at timestamptz not null default clock_timestamp()
);
alter table bot_private.rm_game_service_sessions enable row level security;
alter table bot_private.rm_game_service_actions enable row level security;
revoke all on bot_private.rm_game_service_sessions,bot_private.rm_game_service_actions
  from public,anon,authenticated;

create function bot_private.rm_game_service_session()
returns bot_private.rm_game_service_sessions
language sql stable security definer set search_path='' as $$
  select s.* from bot_private.rm_game_service_sessions s
  where s.user_id=auth.uid() and s.session_id::text=auth.jwt()->>'session_id';
$$;

create function bot_private.rm_game_service_active(s bot_private.rm_game_service_sessions)
returns boolean language sql stable security definer set search_path='' as $$
  select coalesce(auth.jwt()->>'aal'='aal2' and s.closed_at is null and s.expires_at>statement_timestamp()
    and exists (select 1 from bot_private.rm_automation_bots b
      join bot_private.rm_automation_credentials c on c.bot=b.bot and c.scope='game_login'
      join public.bot_auth_accounts a on a.bot_id=b.bot and a.auth_user_id=s.user_id
      where b.bot=s.bot and b.state='enabled' and b.game_service_enabled
        and c.digest=s.credential_digest and c.expires_at>statement_timestamp()),false);
$$;

create function public.rm_test_game_service_open(p_token text)
returns boolean language plpgsql security definer set search_path='' as $$
declare b text:=bot_private.rm_automation_identity('game_login',p_token);
sid text:=auth.jwt()->>'session_id';
begin
  if not coalesce(auth.jwt()->>'aal'='aal2' and sid ~ '^[a-f0-9]{8}(-[a-f0-9]{4}){3}-[a-f0-9]{12}$',false)
    then return false; end if;
  insert into bot_private.rm_game_service_sessions(session_id,bot,user_id,credential_digest,expires_at)
    select sid::uuid,b,auth.uid(),c.digest,least(c.expires_at,clock_timestamp()+interval '4 minutes')
    from bot_private.rm_automation_bots worker
    join public.bot_auth_accounts a on a.bot_id=worker.bot and a.auth_user_id=auth.uid()
    join bot_private.rm_automation_credentials c on c.bot=worker.bot and c.scope='game_login'
    where worker.bot=b and worker.state='enabled' and worker.game_service_enabled
      and c.digest=extensions.digest(p_token,'sha256') and c.expires_at>clock_timestamp()
    on conflict(session_id) do nothing;
  if not found then return false; end if;
  insert into bot_private.rm_game_service_actions(session_id,action) values(sid::uuid,'open');
  return true;
end $$;

create function public.rm_test_game_service_note(p_action text)
returns boolean language plpgsql security definer set search_path='' as $$
declare s bot_private.rm_game_service_sessions:=bot_private.rm_game_service_session();
begin
  if s.session_id is null or not bot_private.rm_game_service_active(s)
    or not coalesce(p_action in ('character','inventory','equipment','skills','dungeons'),false) then return false; end if;
  insert into bot_private.rm_game_service_actions(session_id,action) values(s.session_id,p_action);
  return true;
end $$;

create function public.rm_test_game_service_close()
returns boolean language plpgsql security definer set search_path='' as $$
declare s bot_private.rm_game_service_sessions:=bot_private.rm_game_service_session();
begin
  update bot_private.rm_game_service_sessions set closed_at=clock_timestamp()
  where session_id=s.session_id and user_id=auth.uid() and closed_at is null;
  if not found then return false; end if;
  insert into bot_private.rm_game_service_actions(session_id,action) values(s.session_id,'close');
  return true;
end $$;

create or replace function public.rm_test_game_account_mode()
returns text language plpgsql stable security definer set search_path='' as $$
declare s bot_private.rm_game_service_sessions:=bot_private.rm_game_service_session();
begin
  if s.session_id is not null then
    return case when bot_private.rm_game_service_active(s) then 'isolated' else 'disabled' end;
  end if;
  return coalesce((select case when (a.enabled and a.validation_until is null)
    or a.validation_until>now() then 'isolated' else 'disabled' end
    from public.bot_auth_accounts a where a.auth_user_id=auth.uid() limit 1),'player');
end $$;

create or replace function public.rm_test_game_data_guard()
returns void language plpgsql security definer set search_path='' as $$
declare account_mode text:=public.rm_test_game_account_mode();
declare route text:=current_setting('request.path',true);
declare verb text:=current_setting('request.method',true);
s bot_private.rm_game_service_sessions:=bot_private.rm_game_service_session();
begin
  if account_mode='player' then return; end if;
  if route='/rpc/rm_test_game_account_mode' and verb in ('GET','POST') then return; end if;
  if route in ('/rpc/rm_test_game_service_open','/rpc/rm_test_game_service_close','/rpc/rm_test_game_service_note')
    and verb='POST' then return; end if;
  if s.session_id is not null then
    if bot_private.rm_game_service_active(s) and route in ('/player_saves','/player_character_slots')
      and verb in ('GET','HEAD') then return; end if;
    raise exception 'Read-only automation session is restricted' using errcode='42501';
  end if;
  if account_mode='isolated' and auth.jwt()->>'aal'='aal2'
    and route in ('/player_saves','/player_character_slots') and verb in ('GET','HEAD','POST','PATCH','DELETE')
    then return; end if;
  raise exception 'Automation account data access is restricted' using errcode='42501';
end $$;

revoke all on function bot_private.rm_game_service_session(),
  bot_private.rm_game_service_active(bot_private.rm_game_service_sessions),
  public.rm_test_game_service_open(text),public.rm_test_game_service_note(text),
  public.rm_test_game_service_close() from public,anon,authenticated;
grant execute on function public.rm_test_game_service_open(text),
  public.rm_test_game_service_note(text),public.rm_test_game_service_close() to authenticated;
notify pgrst,'reload schema';
