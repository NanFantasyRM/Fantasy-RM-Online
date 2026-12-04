BEGIN;
DO $$
DECLARE m text := 'fixture-' || gen_random_uuid()::text;
  b jsonb;
  claimed record;
  aid uuid := gen_random_uuid();
  location text := 'account:' || aid::text || ':slot:2';
  report_time timestamptz := '2000-01-01 00:00:00+00';
BEGIN
  b := jsonb_build_array(jsonb_build_object('id',m,'from','5511999999999','command','bots.help'));
  IF public.bot_whatsapp_enqueue(b) <> 1 OR public.bot_whatsapp_enqueue(b) <> 0 THEN
    RAISE EXCEPTION 'Webhook storage was not idempotent';
  END IF;
  UPDATE bot_private.whatsapp_inbox SET received_at=now()-interval '22 hours' WHERE message_id=m;
  SELECT * INTO claimed FROM public.bot_whatsapp_claim();
  IF claimed.message_id IS DISTINCT FROM m OR claimed.reply NOT LIKE '%/ajuda%'
    OR NOT public.bot_whatsapp_finish(m,'sent') OR public.bot_whatsapp_finish(m,'sent') THEN
    RAISE EXCEPTION 'Unexpected queue state or duplicate completion';
  END IF;
  IF has_function_privilege('anon','public.bot_whatsapp_enqueue(jsonb)','EXECUTE')
    OR has_function_privilege('authenticated','public.bot_whatsapp_enqueue(jsonb)','EXECUTE') THEN
    RAISE EXCEPTION 'Anonymous or player queue access';
  END IF;
  INSERT INTO public.bot_guardian_security_reports(report_period,summary)
  VALUES(report_time,jsonb_build_object(
    'unexplainedIncreases',jsonb_build_array(jsonb_build_object('character_id',location,'field','gold','observed',5,'recorded',0)),
    'duplicateIds',jsonb_build_array(
      jsonb_build_object('locations',jsonb_build_array(location),'item_id','same-slot'),
      jsonb_build_object('locations',jsonb_build_array(location,'account:'||aid::text||':slot:3'),'item_id','cross-slot'))));
  IF (SELECT count(*) FROM public.bot_guardian_security_findings
      WHERE report_period=report_time AND account_id=aid AND character_slot=2
        AND (severity,subject) IN (('baixo','gold'),('moderado','same-slot'),('alto','cross-slot'))) <> 3 THEN
    RAISE EXCEPTION 'Missing evidence severity';
  END IF;
END;
$$;
ROLLBACK;
