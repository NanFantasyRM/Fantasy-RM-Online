BEGIN;
DO $$
DECLARE u uuid; n bigint; v_request uuid := gen_random_uuid();
BEGIN
 SELECT id INTO STRICT u FROM auth.users LIMIT 1;
 INSERT INTO bot_private.messenger_admins VALUES(u) ON CONFLICT DO NOTHING;
 PERFORM set_config('request.jwt.claims',jsonb_build_object('sub',u,'aal','aal1')::text,true);
 IF NOT public.rm_messenger_access(false) OR public.rm_messenger_access(true) THEN RAISE EXCEPTION 'MFA enforcement failed'; END IF;
 BEGIN PERFORM public.rm_messenger_history('guardian'); RAISE EXCEPTION 'History allowed without MFA'; EXCEPTION WHEN insufficient_privilege THEN NULL; END;
 PERFORM set_config('request.jwt.claims',jsonb_build_object('sub',u,'aal','aal2')::text,true);
 PERFORM public.rm_messenger_send('guardian','Ver alertas',v_request);
 PERFORM public.rm_messenger_send('guardian','Ver alertas',v_request);
 SELECT count(*) INTO n FROM bot_private.messenger_messages m WHERE m.request_id=v_request;
 IF n<>2 THEN RAISE EXCEPTION 'Incorrect idempotency'; END IF;
 IF NOT EXISTS(SELECT 1 FROM public.rm_messenger_history('guardian') h WHERE direction='bot' AND body LIKE 'Relatório do Guardian%') THEN RAISE EXCEPTION 'Missing real report'; END IF;
 INSERT INTO public.bot_guardian_security_reports(report_period,generated_at,summary) VALUES('2099-01-01','2099-01-01','{}');
 IF NOT EXISTS(SELECT 1 FROM public.rm_messenger_history('guardian') h WHERE body LIKE 'Relatório automático%') THEN RAISE EXCEPTION 'Missing bridge'; END IF;
 PERFORM set_config('request.jwt.claims','{"aal":"aal2"}',true);
 IF public.rm_messenger_access(true) THEN RAISE EXCEPTION 'Allowed non-admin'; END IF;
END $$;
SELECT 'PASS: privileged history, idempotency, real Guardian report and report trigger' AS verification;
ROLLBACK;
