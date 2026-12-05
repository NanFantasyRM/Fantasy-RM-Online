BEGIN;
DO $$
DECLARE admin uuid; r uuid:=gen_random_uuid(); task uuid; other uuid:=gen_random_uuid();
BEGIN
 SELECT user_id INTO STRICT admin FROM bot_private.messenger_primary_admin;
 PERFORM set_config('request.jwt.claims',jsonb_build_object('sub',admin,'aal','aal1')::text,true);
 BEGIN PERFORM public.rm_messenger_task_submit('sentinel','Verifique o preview',r); RAISE EXCEPTION 'AAL1 allowed';
 EXCEPTION WHEN insufficient_privilege THEN NULL; END;
 PERFORM set_config('request.jwt.claims',jsonb_build_object('sub',admin,'aal','aal2')::text,true);
 task:=public.rm_messenger_task_submit('sentinel','Verifique se o preview está disponível',r);
 IF task<>public.rm_messenger_task_submit('sentinel','Verifique se o preview está disponível',r) THEN RAISE EXCEPTION 'Duplicate'; END IF;
 IF NOT public.rm_messenger_task_update(task,'queued','running','Verificação iniciada.') THEN RAISE EXCEPTION 'Claim failed'; END IF;
 IF public.rm_messenger_task_update(task,'queued','running','Segunda tentativa.') THEN RAISE EXCEPTION 'Duplicate claim'; END IF;
 IF NOT public.rm_messenger_task_update(task,'running','completed','Resposta do preview verificada.') THEN RAISE EXCEPTION 'Completion failed'; END IF;
 IF NOT EXISTS(SELECT FROM public.rm_messenger_task_list('sentinel') WHERE id=task AND status='completed') THEN RAISE EXCEPTION 'Missing final status'; END IF;
 IF (SELECT count(*) FROM public.rm_messenger_history('sentinel') WHERE body LIKE '%'||task::text||'%')<>3 THEN RAISE EXCEPTION 'Missing updates'; END IF;
 task:=public.rm_messenger_task_submit('tester','Selecione um personagem',gen_random_uuid());
 IF NOT EXISTS(SELECT FROM public.rm_messenger_task_list('tester') WHERE id=task AND kind='character_selection' AND status='queued') THEN RAISE EXCEPTION 'Wrong task classification'; END IF;
 IF has_function_privilege('authenticated','public.rm_messenger_task_update(uuid,text,text,text)','EXECUTE') THEN RAISE EXCEPTION 'Client can mark complete'; END IF;
 PERFORM set_config('request.jwt.claims',jsonb_build_object('sub',other,'aal','aal2')::text,true);
 BEGIN PERFORM public.rm_messenger_task_list('sentinel'); RAISE EXCEPTION 'Other account allowed'; EXCEPTION WHEN insufficient_privilege THEN NULL; END;
END $$;
SELECT 'PASS: queue, progress in private chat, duplicate handling and access controls' AS result;
ROLLBACK;