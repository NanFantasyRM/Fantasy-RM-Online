BEGIN;
DO $$
DECLARE admin uuid; r uuid; b text; item text;
BEGIN
 SELECT user_id INTO STRICT admin FROM bot_private.messenger_primary_admin;
 PERFORM set_config('request.jwt.claims',jsonb_build_object('sub',admin,'aal','aal1')::text,true);
 BEGIN PERFORM public.rm_messenger_ask('guardian','relatório',gen_random_uuid()); RAISE EXCEPTION 'AAL1 could write'; EXCEPTION WHEN insufficient_privilege THEN NULL; END;
 PERFORM set_config('request.jwt.claims',jsonb_build_object('sub',admin,'aal','aal2')::text,true);
 FOREACH b IN ARRAY ARRAY['guardian','sentinel','tester'] LOOP
   r:=gen_random_uuid();
   item:=CASE b WHEN 'guardian' THEN 'Quantas movimentações de recursos foram registradas?' WHEN 'sentinel' THEN 'Como está o monitoramento?' ELSE 'Tem algum resultado de teste?' END;
   PERFORM public.rm_messenger_ask(b,item,r);
   PERFORM public.rm_messenger_ask(b,item,r);
   IF (SELECT count(*) FROM bot_private.messenger_messages WHERE request_id=r)<>2 THEN RAISE EXCEPTION 'Missing or duplicated pair'; END IF;
 END LOOP;
END $$;
SELECT 'PASS: three replies, idempotency, and MFA enforcement' AS result;
ROLLBACK;