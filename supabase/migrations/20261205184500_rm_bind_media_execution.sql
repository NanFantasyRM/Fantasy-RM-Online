alter table bot_private.rm_evidence_uploaders add column approved_task_id uuid;
revoke execute on function public.rm_media_claim(bigint,integer) from authenticated;

create function public.rm_media_claim(p_run bigint,p_attempt integer,p_task_id uuid,p_bot text)
returns table(id uuid,kind text,lease uuid,bot text)
language plpgsql security definer set search_path='' as $$
declare u bot_private.rm_evidence_uploaders; t bot_private.messenger_tasks;
begin
 select * into u from bot_private.rm_evidence_uploaders
 where user_id=auth.uid() and expires_at>clock_timestamp()
 and allowed_run_id=p_run and allowed_attempt=p_attempt
 and approved_task_id=p_task_id and rm_evidence_uploaders.bot=p_bot for update;
 if not found or u.media_task_id is not null then return; end if;
 select * into t from bot_private.messenger_tasks q
 where q.id=p_task_id and q.bot=u.bot and q.created_at>clock_timestamp()-interval '24 hours'
 and q.kind in ('screenshot','record_15','record_30') and q.status='queued'
 order by q.created_at,q.id limit 1 for update skip locked;
 if not found then return; end if;
 update bot_private.messenger_tasks q set status='running',detail='Executor preparando a captura local.',
 lease_id=gen_random_uuid(),lease_until=least(u.expires_at,clock_timestamp()+interval '3 minutes'),updated_at=clock_timestamp()
 where q.id=t.id returning q.* into t;
 update bot_private.rm_evidence_uploaders x set media_task_id=t.id where x.user_id=u.user_id;
 insert into bot_private.messenger_messages(bot,owner_id,direction,body)
 values(t.bot,t.owner_id,'bot',format('Tarefa %s · em execução no ambiente de teste.',t.id));
 return query select t.id,t.kind,t.lease_id,t.bot;
end $$;

create or replace function public.rm_media_finish(p_id uuid,p_lease uuid,p_ok boolean,p_detail text)
returns boolean language plpgsql security definer set search_path='' as $$
declare u bot_private.rm_evidence_uploaders; t bot_private.messenger_tasks; object_path text;
begin
 select * into u from bot_private.rm_evidence_uploaders
 where user_id=auth.uid() and expires_at>clock_timestamp() and media_task_id=p_id
 and approved_task_id=p_id and allowed_run_id>0 and allowed_attempt>0 for update;
 if not found or p_ok is null or coalesce(length(btrim(p_detail)),0) not between 1 and 300 then return false; end if;
 select * into t from bot_private.messenger_tasks q where q.id=p_id and q.bot=u.bot
 and q.status='running' and q.lease_id=p_lease and q.lease_until>clock_timestamp() for update;
 if not found then return false; end if;
 if p_ok then
   object_path:=concat(u.bot,'/',u.allowed_run_id,'/',u.allowed_attempt,'/request.',
     case when t.kind='screenshot' then 'png' else 'webm' end);
   if not exists(select 1 from storage.objects o where o.bucket_id='rm-bot-evidence'
        and o.name=object_path and o.owner_id=auth.uid()::text and o.created_at>=t.updated_at
        and o.metadata->>'size' ~ '^[1-9][0-9]*$'
        and o.metadata->>'mimetype'=case when t.kind='screenshot' then 'image/png' else 'video/webm' end) then return false; end if;
 end if;
 update bot_private.messenger_tasks q set status=case when p_ok then 'completed' else 'failed' end,
 detail=p_detail,evidence_path=object_path,lease_id=null,lease_until=null,updated_at=clock_timestamp()
 where q.id=t.id;
 insert into bot_private.messenger_messages(bot,owner_id,direction,body)
 values(t.bot,t.owner_id,'bot',format('Tarefa %s · %s. %s',t.id,
 case when p_ok then 'concluída' else 'falhou' end,p_detail));
 return true;
end $$;

create function public.rm_media_upload_ready(p_id uuid,p_lease uuid)
returns boolean language plpgsql security definer set search_path='' as $$
begin
  perform 1 from bot_private.rm_evidence_uploaders u where u.user_id=auth.uid()
    and u.expires_at>clock_timestamp() and u.approved_task_id=p_id and u.media_task_id=p_id for update;
  if not found then return false; end if;
  update bot_private.messenger_tasks t set detail='Captura gerada. Enviando arquivo privado.',
    updated_at=clock_timestamp()
  from bot_private.rm_evidence_uploaders u
  where u.user_id=auth.uid() and u.bot=t.bot and t.id=p_id
    and t.status='running' and t.lease_id=p_lease and t.lease_until>clock_timestamp();
  return found;
end $$;

create or replace function public.rm_evidence_upload_allowed(p_name text)
returns boolean language sql stable security definer set search_path='' as $$
  select exists (
    select 1 from bot_private.rm_evidence_uploaders u
    where u.user_id=auth.uid() and u.expires_at>statement_timestamp()
      and u.allowed_run_id>0 and u.allowed_attempt>0
      and (
        (u.approved_task_id is null and u.media_task_id is null
          and p_name in (concat(u.bot,'/',u.allowed_run_id,'/',u.allowed_attempt,'/entry.png'),
                         concat(u.bot,'/',u.allowed_run_id,'/',u.allowed_attempt,'/entry.webm')))
        or exists (
          select 1 from bot_private.messenger_tasks t
          where t.id=u.approved_task_id and t.id=u.media_task_id and t.bot=u.bot
            and t.status='running' and t.lease_until>statement_timestamp()
            and p_name=concat(u.bot,'/',u.allowed_run_id,'/',u.allowed_attempt,'/request.',
              case when t.kind='screenshot' then 'png' else 'webm' end)
        )
      )
  );
$$;

create function public.rm_media_download_allowed(p_path text)
returns boolean language sql stable security definer set search_path='' as $$
  select p_path ~ '/entry\.(png|webm)$' or exists (
    select 1 from bot_private.messenger_tasks t where t.evidence_path=p_path
      and t.owner_id=auth.uid() and t.status='completed'
  );
$$;
revoke all on function public.rm_media_download_allowed(text) from public,anon;
grant execute on function public.rm_media_download_allowed(text) to authenticated;
alter policy rm_evidence_read on storage.objects using (
  bucket_id='rm-bot-evidence' and public.rm_messenger_access(true)
  and created_at>now()-interval '7 days' and public.rm_media_download_allowed(name)
);

create function public.rm_media_chat_list(p_bot text)
returns table(path text,captured_at timestamptz,media_type text,available boolean,
  task_id uuid,kind text,status text)
language sql stable security definer set search_path='' as $$
  select m.path,coalesce(o.created_at,m.completed_at),
    case when right(m.path,4)='.png' then 'image/png' else 'video/webm' end,
    coalesce(o.created_at>now()-interval '7 days',false),
    m.task_id,m.kind,m.status
  from (
    select t.evidence_path as path,t.updated_at as completed_at,t.id as task_id,t.kind,t.status
    from bot_private.messenger_tasks t
    where t.owner_id=auth.uid() and t.bot=p_bot and t.status='completed' and t.evidence_path is not null
    union all
    select h.path,h.captured_at,null::uuid,null::text,null::text from bot_private.rm_evidence_chat_history h
    where split_part(h.path,'/',1)=p_bot
      and not exists (select 1 from bot_private.messenger_tasks t where t.evidence_path=h.path)
  ) m
  left join storage.objects o on o.bucket_id='rm-bot-evidence' and o.name=m.path
  where public.rm_messenger_access(true) and p_bot in ('sentinel','tester')
  order by coalesce(o.created_at,m.completed_at) desc,m.path limit 100;
$$;

create function bot_private.rm_media_expire()
returns void language sql security definer set search_path='' as $$
  with expired as (
    update bot_private.messenger_tasks t set status='failed',detail='O prazo da tarefa expirou.',
      lease_id=null,lease_until=null,updated_at=clock_timestamp()
    where t.kind in ('screenshot','record_15','record_30') and
      ((t.status='queued' and t.created_at<=clock_timestamp()-interval '24 hours') or
       (t.status='running' and t.lease_until<=clock_timestamp()))
    returning t.id,t.bot,t.owner_id
  )
  insert into bot_private.messenger_messages(bot,owner_id,direction,body)
  select e.bot,e.owner_id,'bot',format('Tarefa %s · falhou. O prazo da tarefa expirou.',e.id)
  from expired e;
$$;

revoke all on function public.rm_media_claim(bigint,integer,uuid,text),
  public.rm_media_upload_ready(uuid,uuid),public.rm_media_chat_list(text) from public,anon;
grant execute on function public.rm_media_claim(bigint,integer,uuid,text),
  public.rm_media_upload_ready(uuid,uuid),public.rm_media_chat_list(text) to authenticated;
revoke all on function bot_private.rm_media_expire() from public,anon,authenticated;
select cron.schedule('rm-test-expire-media-tasks','* * * * *','select bot_private.rm_media_expire();');
notify pgrst,'reload schema';
