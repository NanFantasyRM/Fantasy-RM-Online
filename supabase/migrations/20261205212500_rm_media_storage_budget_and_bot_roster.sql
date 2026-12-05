create table bot_private.rm_automation_storage_budget (
  singleton boolean primary key default true check (singleton),
  max_bytes bigint not null default 134217728 check (max_bytes between 10485760 and 536870912)
);
insert into bot_private.rm_automation_storage_budget default values;
alter table bot_private.rm_automation_storage_budget enable row level security;
revoke all on bot_private.rm_automation_storage_budget from public,anon,authenticated;

alter table bot_private.rm_automation_media_runs
  add column reserved_bytes integer check (reserved_bytes between 1 and 10485760),
  add column reserved_until timestamptz;

create function public.rm_automation_media_reserve(p_token text,p_id uuid,p_lease uuid,p_bytes integer)
returns text language plpgsql security definer set search_path='' as $$
declare target text; maximum bigint; used bigint; reserved bigint;
begin
  if not coalesce(p_bytes between 1 and 10485760,false) then return null; end if;
  target:=public.rm_automation_media_upload(p_token,p_id,p_lease,false);
  if target is null then return null; end if;
  select max_bytes into strict maximum from bot_private.rm_automation_storage_budget for update;
  select coalesce(sum(case when o.metadata->>'size' ~ '^[0-9]{1,16}$'
    then (o.metadata->>'size')::bigint else 10485760 end),0) into used
  from storage.objects o where o.bucket_id='rm-bot-evidence';
  select coalesce(sum(a.reserved_bytes),0) into reserved
  from bot_private.rm_automation_media_runs a
  where a.reserved_until>clock_timestamp()
    and not exists(select 1 from storage.objects o where o.bucket_id='rm-bot-evidence'
      and o.name in (concat(a.bot,'/0/',a.object_id,'/request.png'),concat(a.bot,'/0/',a.object_id,'/request.webm')));
  if used+reserved+p_bytes>maximum then return null; end if;

  update bot_private.rm_automation_media_runs a
  set reserved_bytes=p_bytes,reserved_until=clock_timestamp()+interval '1 minute'
  where a.task_id=p_id and a.lease_id=p_lease and a.reserved_until is null;
  if not found then return null; end if;
  return target;
end $$;

alter table bot_private.rm_automation_bots add column game_service_enabled boolean not null default false;

-- Only the service identity can discover its own bot slots. This endpoint
-- cannot mint a user session, modify a save, or change the manual MFA level.
create function public.rm_automation_game_roster(p_token text)
returns table(bot text,slot smallint,name text,character_class text)
language sql stable security definer set search_path='' as $$
  with identity as (
    select b.bot,a.auth_user_id
    from bot_private.rm_automation_bots b join public.bot_auth_accounts a on a.bot_id=b.bot
    where b.bot=bot_private.rm_automation_identity('game_login',p_token)
      and b.game_service_enabled and a.auth_user_id is not null
  ), own_slots as (
    select i.bot,1::smallint as slot,p.player from identity i
      join public.player_saves p on p.user_id=i.auth_user_id
    union all
    select i.bot,p.slot,p.player from identity i
      join public.player_character_slots p on p.user_id=i.auth_user_id
  )
  select s.bot,s.slot,left(s.player->>'name',80),left(s.player->>'cls',32)
    from own_slots s where jsonb_typeof(s.player)='object'
    order by s.slot;
$$;

revoke all on function public.rm_automation_media_reserve(text,uuid,uuid,integer),
  public.rm_automation_game_roster(text) from public,anon,authenticated;
grant execute on function public.rm_automation_media_reserve(text,uuid,uuid,integer),
  public.rm_automation_game_roster(text) to service_role;
notify pgrst,'reload schema';
