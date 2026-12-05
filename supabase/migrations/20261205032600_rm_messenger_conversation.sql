CREATE FUNCTION public.rm_messenger_ask(p_bot text,p_body text,p_request uuid)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE
  question text := translate(lower(btrim(p_body)),'áàãâéêíóôõúç','aaaaeeiooouc');
  answer text;
BEGIN
  IF NOT public.rm_messenger_access() THEN RAISE EXCEPTION 'Access denied' USING ERRCODE='42501'; END IF;
  IF p_request IS NULL OR coalesce(length(question),0) NOT BETWEEN 1 AND 4000
    OR p_bot IS NULL OR p_bot NOT IN ('guardian','sentinel','tester') THEN
    RAISE EXCEPTION 'Invalid message' USING ERRCODE='22023';
  END IF;
  IF p_bot='guardian' AND question ~ '(alert|evid|irregular|gravidade|recurso|transa|relator|auditor|seguran)' THEN
    IF question !~ '(recurso|transa)' THEN
      PERFORM public.rm_messenger_send(p_bot,p_body,p_request);
      RETURN;
    END IF;
    SELECT format('Há %s movimentações no histórico autoritativo do ambiente de teste. A última entrada foi em %s BRT.',
      count(*),coalesce(to_char(max(created_at) AT TIME ZONE 'America/Sao_Paulo','DD/MM/YYYY HH24:MI'),'horário indisponível'))
      INTO answer FROM public.bot_resource_transactions;
  ELSIF p_bot IN ('sentinel','tester') AND question ~ '(status|dispon|erro|falh|ultim|relator|test|verifica|resultado|atividad|monitor|funcion)' THEN
    SELECT string_agg(line,E'\n' ORDER BY created_at DESC) INTO answer FROM (
      SELECT e.created_at,format('%s BRT · [%s] %s',to_char(e.created_at AT TIME ZONE 'America/Sao_Paulo','DD/MM/YYYY HH24:MI'),e.severity,e.summary) AS line
      FROM public.bot_operational_events e
      WHERE e.bot_id=p_bot AND (question !~ '(erro|falh)' OR e.severity IN ('warning','error','critical'))
      ORDER BY e.created_at DESC LIMIT 3
    ) events;
    answer:=coalesce(answer,'Não encontrei eventos registrados que correspondam à sua pergunta no ambiente de teste.');
  ELSE
    answer:=CASE p_bot WHEN 'guardian' THEN 'Posso consultar o último relatório, irregularidades, evidências e o histórico de recursos.'
      WHEN 'sentinel' THEN 'Posso consultar disponibilidade, últimos eventos e falhas registradas pelo monitoramento.'
      ELSE 'Posso consultar os últimos resultados de testes e falhas registradas.' END;
  END IF;
  INSERT INTO bot_private.messenger_messages(bot,owner_id,request_id,direction,body)
    VALUES(p_bot,auth.uid(),p_request,'admin',btrim(p_body)) ON CONFLICT DO NOTHING;
  IF NOT FOUND THEN RETURN; END IF;
  INSERT INTO bot_private.messenger_messages(bot,owner_id,request_id,direction,body)
    VALUES(p_bot,auth.uid(),p_request,'bot',answer);
END $$;
REVOKE ALL ON FUNCTION public.rm_messenger_ask(text,text,uuid) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.rm_messenger_ask(text,text,uuid) TO authenticated;