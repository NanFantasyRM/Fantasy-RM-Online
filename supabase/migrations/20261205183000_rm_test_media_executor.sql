alter table bot_private.rm_evidence_uploaders add column media_task_id uuid;
alter table bot_private.messenger_tasks add column evidence_path text;

create function public.rm_media_claim(p_run bigint,p_attempt integer)
returns table(id uuid,kind text,lease uuid,bot text)
language plpgsql security definer set search_path='' as $$
declare u bot_private.rm_evidence_uploaders; t bot_private.messenger_tasks;
begin
 select * into u from bot_private.rm_evidence_uploaders
 where user_id=auth.uid() and expires_at>clock_timestamp()
 and allowed_run_id=p_run and allowed_attempt=p_attempt for update;
 if not found or u.media_task_id is not null then return; end if;
 with expired as (
   update bot_private.messenger_tasks q set status='failed',detail='O executor perdeu o prazo da tarefa.',
   lease_id=null,lease_until=null,updated_at=clock_timestamp()
   where q.bot=u.bot and q.kind in ('screenshot','record_15','record_30')
   and q.status='running' and q.lease_until<=clock_timestamp() returning q.*
 )
 insert into bot_private.messenger_messages(bot,owner_id,direction,body)
 select e.bot,e.owner_id,'bot',format('Tarefa %s · falhou. O prazo do executor expirou.',e.id) from expired e;
 select * into t from bot_private.messenger_tasks q
 where q.bot=u.bot and q.kind in ('screenshot','record_15','record_30') and q.status='queued'
 order by q.created_at,q.id limit 1 for update skip locked;
 if not found then return; end if;
 update bot_private.messenger_tasks q set status='running',detail='Executor preparando a captura local.',
 lease_id=gen_random_uuid(),lease_until=clock_timestamp()+interval '3 minutes',updated_at=clock_timestamp()
 where q.id=t.id returning q.* into t;
 update bot_private.rm_evidence_uploaders x set media_task_id=t.id where x.user_id=u.user_id;
 insert into bot_private.messenger_messages(bot,owner_id,direction,body)
 values(t.bot,t.owner_id,'bot',format('Tarefa %s · em execução no ambiente de teste.',t.id));
 return query select t.id,t.kind,t.lease_id,t.bot;
end $$;

create function public.rm_media_finish(p_id uuid,p_lease uuid,p_ok boolean,p_detail text)
returns boolean language plpgsql security definer set search_path='' as $$
declare u bot_private.rm_evidence_uploaders; t bot_private.messenger_tasks; object_path text;
begin
 select * into u from bot_private.rm_evidence_uploaders
 where user_id=auth.uid() and expires_at>clock_timestamp() and media_task_id=p_id
 and allowed_run_id>0 and allowed_attempt>0 for update;
 if not found or p_ok is null or coalesce(length(btrim(p_detail)),0) not between 1 and 300 then return false; end if;
 select * into t from bot_private.messenger_tasks q where q.id=p_id and q.bot=u.bot
 and q.status='running' and q.lease_id=p_lease and q.lease_until>clock_timestamp() for update;
 if not found then return false; end if;
 if p_ok then
   object_path:=concat(u.bot,'/',u.allowed_run_id,'/',u.allowed_attempt,'/entry.',
     case when t.kind='screenshot' then 'png' else 'webm' end);
   if not exists(select 1 from storage.objects o where o.bucket_id='rm-bot-evidence'
        and o.name=object_path and o.owner_id=auth.uid()::text and o.created_at>=t.updated_at
        and o.metadata->>'size' ~ '^[1-9][0-9]*$') then return false; end if;
 end if;
 update bot_private.messenger_tasks q set status=case when p_ok then 'completed' else 'failed' end,
 detail=p_detail,evidence_path=object_path,lease_id=null,lease_until=null,updated_at=clock_timestamp()
 where q.id=t.id;
 insert into bot_private.messenger_messages(bot,owner_id,direction,body)
 values(t.bot,t.owner_id,'bot',format('Tarefa %s · %s. %s',t.id,
 case when p_ok then 'concluída' else 'falhou' end,p_detail));
 return true;
end $$;
revoke all on function public.rm_media_claim(bigint,integer),public.rm_media_finish(uuid,uuid,boolean,text) from public,anon;
grant execute on function public.rm_media_claim(bigint,integer),public.rm_media_finish(uuid,uuid,boolean,text) to authenticated;
notify pgrst,'reload schema';
