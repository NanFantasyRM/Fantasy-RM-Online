DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM cron.job WHERE jobname = 'guardian-security-report') THEN
    RAISE EXCEPTION 'Expected Guardian test scheduler';
  END IF;
END $$;

CREATE TABLE bot_private.messenger_admins (user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE);
CREATE TABLE bot_private.messenger_messages (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  bot text NOT NULL CHECK (bot IN ('guardian','sentinel','tester')),
  owner_id uuid,
  request_id uuid,
  direction text NOT NULL CHECK (direction IN ('admin','bot')),
  body text NOT NULL CHECK (length(body) BETWEEN 1 AND 12000),
  created_at timestamptz NOT NULL DEFAULT clock_timestamp(),
  UNIQUE (owner_id, request_id, direction)
);
CREATE INDEX ON bot_private.messenger_messages (bot, id DESC);
ALTER TABLE bot_private.messenger_admins ENABLE ROW LEVEL SECURITY;
ALTER TABLE bot_private.messenger_messages ENABLE ROW LEVEL SECURITY;

CREATE FUNCTION public.rm_messenger_access(p_require_mfa boolean DEFAULT true)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path='' AS $$
  SELECT EXISTS (SELECT 1 FROM bot_private.messenger_admins WHERE user_id=auth.uid())
    AND (NOT p_require_mfa OR coalesce(auth.jwt()->>'aal'='aal2',false));
$$;

CREATE FUNCTION public.rm_messenger_history(p_bot text, p_before bigint DEFAULT NULL)
RETURNS TABLE(id bigint, direction text, body text, created_at timestamptz)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path='' AS $$
BEGIN
  IF NOT public.rm_messenger_access() THEN RAISE EXCEPTION 'Access denied' USING ERRCODE='42501'; END IF;
  RETURN QUERY SELECT m.id,m.direction,m.body,m.created_at FROM bot_private.messenger_messages m
    WHERE m.bot=p_bot AND (m.owner_id IS NULL OR m.owner_id=auth.uid())
      AND (p_before IS NULL OR m.id<p_before)
    ORDER BY m.id DESC LIMIT 100;
END $$;

CREATE FUNCTION public.rm_messenger_send(p_bot text, p_body text, p_request uuid)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE
  reply text;
  report record;
  finding_text text;
BEGIN
  IF NOT public.rm_messenger_access() THEN RAISE EXCEPTION 'Access denied' USING ERRCODE='42501'; END IF;
  IF p_request IS NULL OR coalesce(length(btrim(p_body)),0) NOT BETWEEN 1 AND 4000 THEN
    RAISE EXCEPTION 'Invalid message' USING ERRCODE='22023';
  END IF;
  INSERT INTO bot_private.messenger_messages(bot,owner_id,request_id,direction,body)
    VALUES(p_bot,auth.uid(),p_request,'admin',btrim(p_body)) ON CONFLICT DO NOTHING;
  IF NOT FOUND THEN RETURN; END IF;
  IF p_bot='guardian' THEN
    SELECT generated_at,summary,report_period INTO report FROM public.bot_guardian_security_reports ORDER BY report_period DESC LIMIT 1;
    IF FOUND THEN
      reply := format('Relatório do Guardian (%s, horário de Brasília). Slots analisados: %s. IDs repetidos: %s. Aumentos a revisar: %s.',
        to_char(report.generated_at AT TIME ZONE 'America/Sao_Paulo','DD/MM/YYYY HH24:MI'),
        coalesce(report.summary->>'scannedSlots','indisponível'),
        coalesce(report.summary->>'duplicateIdCount','indisponível'),
        coalesce(report.summary->>'unexplainedIncreaseCount','indisponível'));
      IF lower(p_body) ~ '(alert|evid|irregular|gravidade)' THEN
        SELECT string_agg(line, E'\n') INTO finding_text FROM (
          SELECT format('%s · %s · conta %s · personagem %s · %s BRT · %s', f.severity,f.finding_type,
            f.account_id,coalesce(f.reported_character_id,'indisponível'),
            to_char(f.observed_at AT TIME ZONE 'America/Sao_Paulo','DD/MM/YYYY HH24:MI'),
            left(f.evidence::text,350)) AS line
          FROM public.bot_guardian_security_findings f WHERE f.report_period=report.report_period
          ORDER BY f.observed_at DESC LIMIT 10
        ) findings;
        reply := reply || E'\n' || coalesce(finding_text,'Nenhuma irregularidade registrada nesse relatório.');
      END IF;
    ELSE reply := 'Nenhum relatório do Guardian disponível.'; END IF;
  ELSE
    SELECT format('%s · %s · %s BRT',e.event_type,left(e.summary,4000),
      to_char(e.created_at AT TIME ZONE 'America/Sao_Paulo','DD/MM/YYYY HH24:MI')) INTO reply
      FROM public.bot_operational_events e WHERE e.bot_id=p_bot ORDER BY e.created_at DESC LIMIT 1;
    reply := coalesce(reply,'Nenhum resultado operacional registrado para este bot no ambiente de teste.');
  END IF;
  INSERT INTO bot_private.messenger_messages(bot,owner_id,request_id,direction,body)
    VALUES (p_bot,auth.uid(),p_request,'bot',reply);
END $$;

CREATE FUNCTION bot_private.rm_messenger_publish_guardian()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
BEGIN
  IF TG_TABLE_NAME='bot_guardian_security_reports' THEN
    INSERT INTO bot_private.messenger_messages(bot,direction,body)
      VALUES ('guardian','bot',format('Relatório automático (%s BRT) · %s',
        to_char(NEW.generated_at AT TIME ZONE 'America/Sao_Paulo','DD/MM/YYYY HH24:MI'), left(NEW.summary::text,8000)));
  ELSE
    INSERT INTO bot_private.messenger_messages(bot,direction,body)
      VALUES ('guardian','bot',format('Irregularidade %s · %s · conta %s · personagem %s · %s BRT · %s',
        NEW.severity,NEW.finding_type,NEW.account_id,coalesce(NEW.reported_character_id,'indisponível'),
        to_char(NEW.observed_at AT TIME ZONE 'America/Sao_Paulo','DD/MM/YYYY HH24:MI'),left(NEW.evidence::text,8000)));
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER rm_messenger_guardian_report AFTER INSERT ON public.bot_guardian_security_reports
FOR EACH ROW EXECUTE FUNCTION bot_private.rm_messenger_publish_guardian();
CREATE TRIGGER rm_messenger_guardian_finding AFTER INSERT ON public.bot_guardian_security_findings
FOR EACH ROW EXECUTE FUNCTION bot_private.rm_messenger_publish_guardian();
REVOKE ALL ON FUNCTION bot_private.rm_messenger_publish_guardian() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.rm_messenger_access(boolean),public.rm_messenger_history(text,bigint),
  public.rm_messenger_send(text,text,uuid) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.rm_messenger_access(boolean),public.rm_messenger_history(text,bigint),
  public.rm_messenger_send(text,text,uuid) TO authenticated;
