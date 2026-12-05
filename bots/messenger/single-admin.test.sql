BEGIN;
DO $$
DECLARE admin_id uuid; admin_email text; other_id uuid := gen_random_uuid();
BEGIN
 SELECT user_id,email INTO STRICT admin_id,admin_email FROM bot_private.messenger_primary_admin;
 IF NOT public.rm_messenger_recovery_allowed(upper(admin_email)) OR public.rm_messenger_recovery_allowed('other@example.invalid') THEN RAISE EXCEPTION 'Recovery allowlist failed'; END IF;
 PERFORM set_config('request.jwt.claims',jsonb_build_object('sub',admin_id,'aal','aal1')::text,true);
 IF NOT public.rm_messenger_access(false) OR public.rm_messenger_access() THEN RAISE EXCEPTION 'AAL1 policy failed'; END IF;
 BEGIN PERFORM public.rm_messenger_history('guardian'); RAISE EXCEPTION 'Read without MFA'; EXCEPTION WHEN insufficient_privilege THEN NULL; END;
 PERFORM set_config('request.jwt.claims',jsonb_build_object('sub',admin_id,'aal','aal2')::text,true);
 IF NOT public.rm_messenger_access() THEN RAISE EXCEPTION 'Admin AAL2 denied'; END IF;
 PERFORM public.rm_messenger_history('guardian');
 PERFORM set_config('request.jwt.claims',jsonb_build_object('sub',other_id,'aal','aal2')::text,true);
 IF public.rm_messenger_access(false) OR public.rm_messenger_access() THEN RAISE EXCEPTION 'Other identity allowed'; END IF;
 IF has_function_privilege('authenticated','public.rm_messenger_accept_invite()','execute') THEN RAISE EXCEPTION 'Public enrollment enabled'; END IF;
END $$;
SELECT 'PASS: recovery allowlist, admin AAL2, denied AAL1, other identity and public enrollment' AS result;
ROLLBACK;