create table bot_private.rm_automation_bots (
  bot text primary key check (bot in ('sentinel','tester')),
  state text not null default 'disabled' check (state in ('disabled','paused','enabled'))
);
insert into bot_private.rm_automation_bots(bot) values ('sentinel'),('tester');

create table bot_private.rm_automation_credentials (
  bot text not null references bot_private.rm_automation_bots(bot),
  scope text not null check (scope in ('messenger_queue','game_login')),
  digest bytea not null unique check (octet_length(digest)=32),
  expires_at timestamptz not null,
  primary key (bot,scope)
);

create table bot_private.rm_automation_admin_events (
  id bigint generated always as identity primary key,
  actor_id uuid not null,
  bot text not null references bot_private.rm_automation_bots(bot),
  scope text,
  action text not null,
  happened_at timestamptz not null default clock_timestamp()
);

alter table bot_private.rm_automation_bots enable row level security;
alter table bot_private.rm_automation_credentials enable row level security;
alter table bot_private.rm_automation_admin_events enable row level security;
revoke all on bot_private.rm_automation_bots,bot_private.rm_automation_credentials,
  bot_private.rm_automation_admin_events from public,anon,authenticated;

create function public.rm_automation_admin_configure(
  p_bot text,p_action text,p_scope text default null,p_digest text default null
)
returns void language plpgsql security definer set search_path='' as $$
begin
  if not coalesce(public.rm_messenger_access(true),false) then
    raise exception 'Access denied' using errcode='42501';
  end if;

  perform 1 from bot_private.rm_automation_bots b where b.bot=p_bot for update;
  if not found then raise exception 'Invalid bot' using errcode='22023'; end if;

  case p_action
    when 'pause' then
      update bot_private.rm_automation_bots set state='paused' where bot=p_bot and state='enabled';
      if not found then raise exception 'Bot must be enabled' using errcode='22023'; end if;
    when 'resume' then
      update bot_private.rm_automation_bots set state='enabled' where bot=p_bot and state='paused';
      if not found then raise exception 'Bot must be paused' using errcode='22023'; end if;
    when 'disable' then
      update bot_private.rm_automation_bots set state='disabled' where bot=p_bot;
      delete from bot_private.rm_automation_credentials where bot=p_bot;
    when 'rotate' then
      if not coalesce(p_scope in ('messenger_queue','game_login') and p_digest ~ '^[a-f0-9]{64}$',false) then
        raise exception 'Invalid credential parameters' using errcode='22023';
      end if;
      insert into bot_private.rm_automation_credentials(bot,scope,digest,expires_at)
      values(p_bot,p_scope,decode(p_digest,'hex'),clock_timestamp()+interval '24 hours')
      on conflict (bot,scope) do update set digest=excluded.digest,expires_at=excluded.expires_at;
    when 'revoke' then
      if not coalesce(p_scope in ('messenger_queue','game_login'),false) then
        raise exception 'Invalid scope' using errcode='22023';
      end if;
      delete from bot_private.rm_automation_credentials where bot=p_bot and scope=p_scope;
    else raise exception 'Invalid action' using errcode='22023';
  end case;

  insert into bot_private.rm_automation_admin_events(actor_id,bot,scope,action)
  values(auth.uid(),p_bot,case when p_action in ('rotate','revoke') then p_scope end,p_action);
end $$;

-- Future queue and game entry points must check this identity before each
-- authorized operation. The caller does not get to choose its bot.
create function bot_private.rm_automation_identity(p_scope text,p_token text)
returns text language sql stable security definer set search_path='' as $$
  select c.bot
  from bot_private.rm_automation_credentials c
  join bot_private.rm_automation_bots b on b.bot=c.bot
  where b.state='enabled' and c.scope=p_scope and c.expires_at>statement_timestamp()
    and p_token ~ '^[a-f0-9]{64}$' and c.digest=extensions.digest(p_token,'sha256');
$$;

revoke all on function public.rm_automation_admin_configure(text,text,text,text),
  bot_private.rm_automation_identity(text,text) from public,anon,authenticated;
grant execute on function public.rm_automation_admin_configure(text,text,text,text) to authenticated;
notify pgrst,'reload schema';
