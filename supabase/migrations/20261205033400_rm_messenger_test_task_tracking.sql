CREATE TABLE bot_private.messenger_tasks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  request_id uuid NOT NULL,
  bot text NOT NULL CHECK (bot IN ('sentinel','tester')),
  kind text NOT NULL CHECK (kind IN ('preview_status','login','character_selection','navigation')),
  request text NOT NULL CHECK (length(request) BETWEEN 1 AND 4000),
  status text NOT NULL DEFAULT 'queued' CHECK (status IN ('queued','running','blocked','completed','failed')),
  detail text CHECK (length(detail) BETWEEN 1 AND 2000),
  created_at timestamptz NOT NULL DEFAULT clock_timestamp(),
  updated_at timestamptz NOT NULL DEFAULT clock_timestamp(),
  UNIQUE(owner_id,request_id)
);
ALTER TABLE bot_private.messenger_tasks ENABLE ROW LEVEL SECURITY;
CREATE INDEX ON bot_private.messenger_tasks(owner_id,bot,created_at DESC);

CREATE FUNCTION public.rm_messenger_task_submit(p_bot text,p_body text,p_request uuid)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE
  question text := translate(lower(btrim(p_body)),'áàãâéêíóôõúç','aaaaeeiooouc');
  task_kind text;
  task_id uuid;
BEGIN
  IF NOT public.rm_messenger_access() THEN RAISE EXCEPTION 'Access denied' USING ERRCODE='42501'; END IF;
  IF p_request IS NULL OR coalesce(length(question),0) NOT BETWEEN 1 AND 4000
    OR p_bot IS NULL OR p_bot NOT IN ('sentinel','tester') THEN
    RAISE EXCEPTION 'Invalid task' USING ERRCODE='22023';
  END IF;
  task_kind := CASE
    WHEN question ~ '(personagem|selecao de heroi)' THEN 'character_selection'
    WHEN question ~ '(naveg|inventar|dungeon|abra|acesse a tela)' THEN 'navigation'
    WHEN question ~ '(entr|login|autentic)' THEN 'login'
    WHEN question ~ '(status|disponib|preview|servidor)' THEN 'preview_status'
  END;
  IF task_kind IS NULL THEN RAISE EXCEPTION 'Task type not supported' USING ERRCODE='22023'; END IF;

  INSERT INTO bot_private.messenger_tasks(owner_id,request_id,bot,kind,request)
    VALUES(auth.uid(),p_request,p_bot,task_kind,btrim(p_body))
    ON CONFLICT(owner_id,request_id) DO NOTHING RETURNING id INTO task_id;
  IF task_id IS NULL THEN
    SELECT id INTO task_id FROM bot_private.messenger_tasks WHERE owner_id=auth.uid() AND request_id=p_request;
    RETURN task_id;
  END IF;

  INSERT INTO bot_private.messenger_messages(bot,owner_id,request_id,direction,body)
    VALUES(p_bot,auth.uid(),p_request,'admin',btrim(p_body)),
      (p_bot,auth.uid(),p_request,'bot',format('Tarefa %s · na fila. Aguardando um executor do ambiente de teste.',task_id));
  RETURN task_id;
END $$;

CREATE FUNCTION public.rm_messenger_task_list(p_bot text)
RETURNS TABLE(id uuid,kind text,status text,detail text,updated_at timestamptz)
LANGUAGE plpgsql SECURITY DEFINER STABLE SET search_path='' AS $$
BEGIN
  IF NOT public.rm_messenger_access() THEN RAISE EXCEPTION 'Access denied' USING ERRCODE='42501'; END IF;
  RETURN QUERY SELECT t.id,t.kind,t.status,t.detail,t.updated_at FROM bot_private.messenger_tasks t
    WHERE t.owner_id=auth.uid() AND t.bot=p_bot ORDER BY t.created_at DESC LIMIT 20;
END $$;

CREATE FUNCTION public.rm_messenger_task_update(p_id uuid,p_expected text,p_status text,p_detail text)
RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE task bot_private.messenger_tasks;
BEGIN
  IF coalesce(length(btrim(p_detail)),0) NOT BETWEEN 1 AND 2000 OR NOT coalesce(
    (p_expected='queued' AND p_status IN ('running','blocked')) OR
    (p_expected='running' AND p_status IN ('blocked','completed','failed')),false) THEN
    RAISE EXCEPTION 'Invalid task transition' USING ERRCODE='22023';
  END IF;
  UPDATE bot_private.messenger_tasks t SET status=p_status,detail=btrim(p_detail),updated_at=clock_timestamp()
  WHERE t.id=p_id AND t.status=p_expected RETURNING * INTO task;
  IF NOT FOUND THEN RETURN false; END IF;
  INSERT INTO bot_private.messenger_messages(bot,owner_id,direction,body)
    VALUES(task.bot,task.owner_id,'bot',format('Tarefa %s · %s. %s',task.id,
      CASE p_status WHEN 'running' THEN 'em execução' WHEN 'completed' THEN 'concluída'
        WHEN 'blocked' THEN 'bloqueada' ELSE 'falhou' END,task.detail));
  RETURN true;
END $$;
REVOKE ALL ON FUNCTION public.rm_messenger_task_submit(text,text,uuid), public.rm_messenger_task_list(text),
  public.rm_messenger_task_update(uuid,text,text,text) FROM PUBLIC,anon,authenticated,service_role;
GRANT EXECUTE ON FUNCTION public.rm_messenger_task_submit(text,text,uuid), public.rm_messenger_task_list(text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.rm_messenger_task_update(uuid,text,text,text) TO service_role;