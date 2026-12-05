alter table bot_private.rm_automation_media_runs add column object_id bigint generated always as identity unique;

create function public.rm_automation_media_upload(
  p_token text,p_id uuid,p_lease uuid,p_complete boolean,p_seconds numeric default null
)
returns text language plpgsql security definer set search_path='' as $$
declare
  worker text:=bot_private.rm_automation_identity('messenger_queue',p_token);
  task bot_private.messenger_tasks;
  target text;
  mime text;
  message text;
begin
  perform 1 from bot_private.rm_automation_bots b
  where b.bot=worker and b.state='enabled' and b.media_queue_enabled for update;
  if not found or bot_private.rm_automation_identity('messenger_queue',p_token) is distinct from worker then
    return null;
  end if;
  select q.* into task from bot_private.messenger_tasks q
  where q.id=p_id and q.bot=worker and q.status='running' and q.lease_id=p_lease
    and q.lease_until>clock_timestamp() and q.detail='Mídia gerada. Preparando o envio privado.'
  for update;
  if not found or p_complete is null then return null; end if;

  mime:=case task.kind when 'screenshot' then 'image/png' else 'video/webm' end;
  select concat(worker,'/0/',a.object_id,'/request.',case mime when 'image/png' then 'png' else 'webm' end)
    into target from bot_private.rm_automation_media_runs a
    where a.task_id=p_id and a.bot=worker and a.lease_id=p_lease;
  if not found then return null; end if;
  if not p_complete then return target; end if;

  if (task.kind='screenshot' and p_seconds is not null)
    or (task.kind in ('record_15','record_30') and not coalesce(
      abs(p_seconds-case task.kind when 'record_15' then 15 else 30 end)<=0.25,false))
    then return null;
  end if;
  if not exists(select 1 from storage.objects o where o.bucket_id='rm-bot-evidence'
    and o.name=target and o.created_at>=task.updated_at and o.metadata->>'mimetype'=mime
    and case when o.metadata->>'size' ~ '^[0-9]{1,8}$'
      then (o.metadata->>'size')::integer between 1 and 10485760 else false end)
    then return null;
  end if;

  message:=case when mime='image/png' then 'Captura privada recebida.'
    else format('Vídeo privado recebido. Duração medida: %s s.',round(p_seconds,3)) end;
  update bot_private.messenger_tasks set status='completed',detail=message,evidence_path=target,
    lease_id=null,lease_until=null,updated_at=clock_timestamp() where id=p_id;
  insert into bot_private.messenger_messages(bot,owner_id,direction,body)
    values(worker,task.owner_id,'bot',format('Tarefa %s · concluída. %s',task.id,message));
  return target;
end $$;

create function public.rm_automation_worker_session(p_token text,p_next_digest text default null)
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
      and c.expires_at<=clock_timestamp()+interval '1 hour' returning c.bot,c.expires_at;
end $$;

revoke all on function public.rm_automation_media_upload(text,uuid,uuid,boolean,numeric),
  public.rm_automation_worker_session(text,text) from public,anon,authenticated;
grant execute on function public.rm_automation_media_upload(text,uuid,uuid,boolean,numeric),
  public.rm_automation_worker_session(text,text) to service_role;
notify pgrst,'reload schema';
