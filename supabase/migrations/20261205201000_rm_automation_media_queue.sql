alter table bot_private.rm_automation_bots
  add column media_queue_enabled boolean not null default false,
  add column daily_media_limit integer not null default 24 check (daily_media_limit between 1 and 100);

create table bot_private.rm_automation_media_runs (
  task_id uuid primary key references bot_private.messenger_tasks(id) on delete cascade,
  bot text not null references bot_private.rm_automation_bots(bot),
  lease_id uuid not null unique,
  claimed_at timestamptz not null default clock_timestamp()
);
create index on bot_private.rm_automation_media_runs(bot,claimed_at);
alter table bot_private.rm_automation_media_runs enable row level security;
revoke all on bot_private.rm_automation_media_runs from public,anon,authenticated;

create function public.rm_automation_media_claim(p_token text)
returns table(task_id uuid,kind text,lease_id uuid,expires_at timestamptz)
language plpgsql security definer set search_path='' as $$
declare
  worker text:=bot_private.rm_automation_identity('messenger_queue',p_token);
  task bot_private.messenger_tasks;
  quota integer;
begin
  select b.daily_media_limit into quota from bot_private.rm_automation_bots b
  where b.bot=worker and b.state='enabled' and b.media_queue_enabled for update;
  if not found or bot_private.rm_automation_identity('messenger_queue',p_token) is distinct from worker then
    return;
  end if;

  if exists(select 1 from bot_private.messenger_tasks q where q.bot=worker
    and q.status='running' and q.lease_until>clock_timestamp()
    and q.kind in ('screenshot','record_15','record_30')) then return; end if;
  if (select count(*) from bot_private.rm_automation_media_runs a where a.bot=worker
    and a.claimed_at>clock_timestamp()-interval '24 hours')>=quota then return; end if;

  select q.* into task from bot_private.messenger_tasks q where q.bot=worker
    and q.status='queued' and q.kind in ('screenshot','record_15','record_30')
    and q.created_at>clock_timestamp()-interval '24 hours'
    and not exists(select 1 from bot_private.rm_automation_media_runs a where a.task_id=q.id)
  order by q.created_at,q.id limit 1 for update skip locked;
  if not found then return; end if;

  update bot_private.messenger_tasks q set status='running',lease_id=gen_random_uuid(),
    lease_until=clock_timestamp()+interval '3 minutes',
    detail='Executor automático preparando a mídia.',updated_at=clock_timestamp()
  where q.id=task.id returning q.* into task;
  insert into bot_private.rm_automation_media_runs(task_id,bot,lease_id)
    values(task.id,worker,task.lease_id);
  insert into bot_private.messenger_messages(bot,owner_id,direction,body)
    values(worker,task.owner_id,'bot',format('Tarefa %s · em execução.',task.id));
  return query select task.id,task.kind,task.lease_id,task.lease_until;
end $$;

create function public.rm_automation_media_update(p_token text,p_id uuid,p_lease uuid,p_stage text)
returns boolean language plpgsql security definer set search_path='' as $$
declare
  worker text:=bot_private.rm_automation_identity('messenger_queue',p_token);
  task bot_private.messenger_tasks;
  message text;
begin
  message:=case p_stage when 'capture' then 'Capturando a tela.'
    when 'upload' then 'Mídia gerada. Preparando o envio privado.'
    when 'failed' then 'O executor automático registrou uma falha.' end;
  if message is null then return false; end if;
  perform 1 from bot_private.rm_automation_bots b
    where b.bot=worker and b.state='enabled' and b.media_queue_enabled for update;
  if not found or bot_private.rm_automation_identity('messenger_queue',p_token) is distinct from worker then
    return false;
  end if;

  update bot_private.messenger_tasks q set detail=message,updated_at=clock_timestamp(),
    status=case when p_stage='failed' then 'failed' else q.status end,
    lease_id=case when p_stage='failed' then null else q.lease_id end,
    lease_until=case when p_stage='failed' then null else q.lease_until end
  where q.id=p_id and q.bot=worker and q.status='running' and q.lease_id=p_lease
    and q.lease_until>clock_timestamp() and q.detail is distinct from message
    and exists(select 1 from bot_private.rm_automation_media_runs a
      where a.task_id=q.id and a.bot=worker and a.lease_id=p_lease)
  returning q.* into task;
  if not found then return false; end if;
  insert into bot_private.messenger_messages(bot,owner_id,direction,body)
    values(worker,task.owner_id,'bot',format('Tarefa %s · %s',task.id,message));
  return true;
end $$;

revoke all on function public.rm_automation_media_claim(text),
  public.rm_automation_media_update(text,uuid,uuid,text) from public,anon,authenticated;
grant execute on function public.rm_automation_media_claim(text),
  public.rm_automation_media_update(text,uuid,uuid,text) to service_role;
notify pgrst,'reload schema';
