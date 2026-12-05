alter table bot_private.rm_automation_credentials add column renewable boolean not null default true;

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

notify pgrst,'reload schema';
