ALTER TABLE bot_private.messenger_tasks DROP CONSTRAINT messenger_tasks_status_check;
ALTER TABLE bot_private.messenger_tasks ADD CONSTRAINT messenger_tasks_status_check
  CHECK (status IN ('queued','running','blocked','completed','failed','cancelled'));
ALTER TABLE bot_private.messenger_tasks ADD COLUMN lease_id uuid, ADD COLUMN lease_until timestamptz;
CREATE INDEX ON bot_private.messenger_tasks(bot,kind,created_at) WHERE status IN ('queued','running');

CREATE FUNCTION public.rm_messenger_task_cancel(p_id uuid)
RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE task bot_private.messenger_tasks;
BEGIN
 IF NOT public.rm_messenger_access() THEN RAISE EXCEPTION 'Access denied' USING ERRCODE='42501'; END IF;
 UPDATE bot_private.messenger_tasks SET status='cancelled',detail='Cancelada pelo administrador.',
  lease_id=NULL,lease_until=NULL,updated_at=clock_timestamp()
 WHERE id=p_id AND owner_id=auth.uid() AND status IN ('queued','running','blocked') RETURNING * INTO task;
 IF NOT FOUND THEN RETURN false; END IF;
 INSERT INTO bot_private.messenger_messages(bot,owner_id,direction,body)
 VALUES(task.bot,task.owner_id,'bot',format('Tarefa %s · cancelada.',task.id));
 RETURN true;
END $$;

CREATE FUNCTION public.rm_messenger_preview_claim(p_bot text)
RETURNS TABLE(id uuid,lease uuid)
LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE task bot_private.messenger_tasks;
BEGIN
 WITH candidate AS (
  SELECT t.id FROM bot_private.messenger_tasks t
  WHERE t.bot=p_bot AND t.kind='preview_status' AND
    (t.status='queued' OR (t.status='running' AND t.lease_until<clock_timestamp()))
  ORDER BY t.created_at,t.id LIMIT 1 FOR UPDATE SKIP LOCKED
 )
 UPDATE bot_private.messenger_tasks t SET status='running',lease_id=gen_random_uuid(),
  lease_until=clock_timestamp()+interval '90 seconds',updated_at=clock_timestamp(),
  detail='Verificação HTTP autenticada do preview em andamento.'
 FROM candidate c WHERE t.id=c.id RETURNING t.* INTO task;
 IF NOT FOUND THEN RETURN; END IF;
 INSERT INTO bot_private.messenger_messages(bot,owner_id,direction,body)
 VALUES(task.bot,task.owner_id,'bot',format('Tarefa %s · em execução. Verificando a entrada do preview.',task.id));
 RETURN QUERY SELECT task.id,task.lease_id;
END $$;

CREATE FUNCTION public.rm_messenger_preview_finish(p_id uuid,p_lease uuid,p_ok boolean,p_evidence text)
RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE task bot_private.messenger_tasks;
BEGIN
 IF p_ok IS NULL OR coalesce(length(btrim(p_evidence)),0) NOT BETWEEN 1 AND 2000 THEN
  RAISE EXCEPTION 'Evidence required' USING ERRCODE='22023';
 END IF;
 UPDATE bot_private.messenger_tasks SET status=CASE WHEN p_ok THEN 'completed' ELSE 'failed' END,
  detail=btrim(p_evidence),lease_id=NULL,lease_until=NULL,updated_at=clock_timestamp()
 WHERE id=p_id AND kind='preview_status' AND status='running' AND lease_id=p_lease
   AND lease_until>clock_timestamp() RETURNING * INTO task;
 IF NOT FOUND THEN RETURN false; END IF;
 INSERT INTO bot_private.messenger_messages(bot,owner_id,direction,body)
 VALUES(task.bot,task.owner_id,'bot',format('Tarefa %s · %s. %s',task.id,
  CASE WHEN p_ok THEN 'concluída' ELSE 'falhou' END,task.detail));
 RETURN true;
END $$;
REVOKE ALL ON FUNCTION public.rm_messenger_task_cancel(uuid), public.rm_messenger_preview_claim(text),
 public.rm_messenger_preview_finish(uuid,uuid,boolean,text) FROM PUBLIC,anon,authenticated,service_role;
GRANT EXECUTE ON FUNCTION public.rm_messenger_task_cancel(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.rm_messenger_preview_claim(text),public.rm_messenger_preview_finish(uuid,uuid,boolean,text) TO service_role;