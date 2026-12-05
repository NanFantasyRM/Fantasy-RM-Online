alter table bot_private.messenger_tasks drop constraint messenger_tasks_kind_check,
add constraint messenger_tasks_kind_check check (kind in ('preview_status','login','character_selection','navigation','screenshot','record_15','record_30'));
CREATE OR REPLACE FUNCTION public.rm_messenger_task_submit(p_bot text, p_body text, p_request uuid)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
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
  IF question ~ '(video|gravacao|grave|gravar)' AND
    (question !~ '\m(15|30)\s*(segundos?|s)\M'
     OR (question ~ '\m15\s*(segundos?|s)\M' AND question ~ '\m30\s*(segundos?|s)\M')) THEN
    RAISE EXCEPTION 'Escolha uma gravação de 15 ou 30 segundos.' USING ERRCODE='22023';
  END IF;
  task_kind := CASE
    WHEN question ~ '(video|gravacao|grave|gravar)' AND question ~ '\m15\s*(segundos?|s)\M' THEN 'record_15'
    WHEN question ~ '(video|gravacao|grave|gravar)' THEN 'record_30'
    WHEN question ~ '(captur|print|screenshot|foto da tela)' THEN 'screenshot'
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
END $function$;
notify pgrst,'reload schema';
