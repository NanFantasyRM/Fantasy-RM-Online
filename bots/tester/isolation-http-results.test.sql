BEGIN;
DO $$
DECLARE b record; route text; evidence jsonb:='{}'; tabs text[]:=ARRAY['friends','chat','pvp','guild','party','ranking','mail','monthly','loginRewards','world'];
BEGIN
 FOREACH route IN ARRAY ARRAY['player_friends','world_chat','private_messages','pvp_ranking','guilds','player_trades','parties','dungeon_sessions'] LOOP
  evidence:=evidence||jsonb_build_object(route,jsonb_build_object('status',404,'code','PGRST205'));
 END LOOP;
 evidence:=evidence||'{"global_ranking":{"status":403,"code":"42501"}}'::jsonb;
 FOR b IN SELECT bot_id,auth_user_id FROM public.bot_auth_accounts WHERE bot_id IN ('sentinel','tester') LOOP
  PERFORM set_config('request.jwt.claims',jsonb_build_object('sub',b.auth_user_id,'aal','aal1')::text,true);
  BEGIN PERFORM public.rm_test_game_record_isolation(tabs,evidence); RAISE EXCEPTION 'AAL1 accepted'; EXCEPTION WHEN insufficient_privilege THEN NULL; END;
  PERFORM set_config('request.jwt.claims',jsonb_build_object('sub',b.auth_user_id,'aal','aal2')::text,true);
  IF public.rm_test_game_record_isolation(tabs,evidence||'{"global_ranking":{"status":404,"code":"PGRST205"}}') THEN RAISE EXCEPTION 'False absence accepted'; END IF;
  IF public.rm_test_game_record_isolation(tabs,evidence||'{"world_chat":{"status":404,"code":"other"}}') THEN RAISE EXCEPTION 'Unverified 404 accepted'; END IF;
  IF NOT public.rm_test_game_record_isolation(tabs,evidence) THEN RAISE EXCEPTION 'Observed results rejected'; END IF;
 END LOOP;
END $$;
SELECT 'PASS: both bot identities, nine observed outcomes, catalog, false 404, MFA' AS result;
ROLLBACK;