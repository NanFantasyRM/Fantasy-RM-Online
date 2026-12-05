alter table bot_private.rm_automation_bots add column worker_seen_at timestamptz;

create or replace function public.rm_automation_worker_session(p_token text,p_next_digest text default null)
returns table(bot text,expires_at timestamptz)
language plpgsql security definer set search_path='' as $$
declare worker text:=bot_private.rm_automation_identity('messenger_queue',p_token);
begin
  perform 1 from bot_private.rm_automation_bots b
    where b.bot=worker and b.state='enabled' and b.media_queue_enabled for update;
  if not found or bot_private.rm_automation_identity('messenger_queue',p_token) is distinct from worker then
    return;
  end if;
  update bot_private.rm_automation_bots set worker_seen_at=clock_timestamp() where rm_automation_bots.bot=worker;
  if p_next_digest is null then
    return query select c.bot,c.expires_at from bot_private.rm_automation_credentials c
      where c.bot=worker and c.scope='messenger_queue';
    return;
  end if;
  if p_next_digest !~ '^[a-f0-9]{64}$'
    or decode(p_next_digest,'hex')=extensions.digest(p_token,'sha256') then return; end if;
  return query update bot_private.rm_automation_credentials c set digest=decode(p_next_digest,'hex'),
    expires_at=clock_timestamp()+interval '24 hours'
    where c.bot=worker and c.scope='messenger_queue'
      and c.renewable and c.expires_at<=clock_timestamp()+interval '1 hour' returning c.bot,c.expires_at;
end $$;


create function public.rm_automation_presence()
returns table(bot text,presence text)
language plpgsql security definer set search_path='' as $$
begin
  if not coalesce(public.rm_messenger_access(true),false) then
    raise exception 'Access denied' using errcode='42501';
  end if;
  return query
    select b.bot,case
      when b.state='paused' then 'paused'
      when b.state='disabled' or not b.media_queue_enabled then 'disabled'
      when not exists(select 1 from bot_private.rm_automation_credentials c
        where c.bot=b.bot and c.scope='messenger_queue' and c.expires_at>statement_timestamp())
        then 'offline'
      when exists(select 1 from bot_private.rm_automation_media_runs a
        join bot_private.messenger_tasks t on t.id=a.task_id and t.lease_id=a.lease_id
        where a.bot=b.bot and t.status='running' and t.lease_until>statement_timestamp())
        then 'busy'
      when b.worker_seen_at>statement_timestamp()-interval '150 seconds' then 'online'
      else 'offline'
    end
    from bot_private.rm_automation_bots b order by b.bot;
end $$;

revoke all on function public.rm_automation_presence() from public,anon,authenticated;
grant execute on function public.rm_automation_presence() to authenticated;
notify pgrst,'reload schema';
