CREATE FUNCTION public.rm_test_game_record_isolation(p_ui text[],p_denied text[])
RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE bot text; save_name text; route text;
  expected_ui text[] := ARRAY['friends','chat','pvp','guild','party','ranking','mail','monthly','loginRewards','world'];
  expected_api text[] := ARRAY['player_friends','world_chat','private_messages','pvp_ranking','guilds','player_trades','parties','dungeon_sessions','global_ranking'];
  previous_route text := current_setting('request.path',true);
  previous_verb text := current_setting('request.method',true);
BEGIN
 IF auth.jwt()->>'aal' IS DISTINCT FROM 'aal2' OR public.rm_test_game_account_mode()<>'isolated'
 THEN RAISE EXCEPTION 'Isolated AAL2 session required' USING ERRCODE='42501'; END IF;
 SELECT b.bot_id,p.character_name INTO bot,save_name FROM public.bot_auth_accounts b
 JOIN public.player_saves p ON p.user_id=b.auth_user_id
 WHERE b.auth_user_id=auth.uid() AND b.bot_id IN ('sentinel','tester');
 IF bot IS NULL THEN RAISE EXCEPTION 'Missing bot save' USING ERRCODE='42501'; END IF;
 IF coalesce(cardinality(p_ui),0)<>cardinality(expected_ui) OR NOT (p_ui @> expected_ui)
  OR coalesce(cardinality(p_denied),0)<>cardinality(expected_api) OR NOT (p_denied @> expected_api)
 THEN RETURN false; END IF;
 IF EXISTS (SELECT 1 FROM public.global_ranking r WHERE r.character_name=save_name) THEN RETURN false; END IF;
 FOREACH route IN ARRAY expected_api LOOP
   PERFORM set_config('request.path','/'||route,true);
   PERFORM set_config('request.method','GET',true);
   BEGIN
     PERFORM public.rm_test_game_data_guard();
     RETURN false;
   EXCEPTION WHEN insufficient_privilege THEN NULL; END;
 END LOOP;
 PERFORM set_config('request.path',coalesce(previous_route,''),true);
 PERFORM set_config('request.method',coalesce(previous_verb,''),true);
 PERFORM pg_advisory_xact_lock(hashtextextended(bot||':browser_isolation',0));
 IF NOT EXISTS(SELECT 1 FROM public.bot_operational_events e WHERE e.bot_id=bot
    AND e.event_type='browser_isolation_verified' AND e.created_at>clock_timestamp()-interval '15 minutes')
 THEN
   INSERT INTO public.bot_operational_events(bot_id,event_type,severity,summary)
   VALUES(bot,'browser_isolation_verified','info',
    format('Sessão de teste com segundo fator de %s. Navegador informou bloqueio de 10 telas e HTTP 403 em 9 rotas. Backend confirmou recusa das rotas e ausência do personagem no ranking global.',save_name));
 END IF;
 RETURN true;
END $$;
REVOKE ALL ON FUNCTION public.rm_test_game_record_isolation(text[],text[]) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.rm_test_game_record_isolation(text[],text[]) TO authenticated;

CREATE OR REPLACE FUNCTION public.rm_test_game_data_guard()
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE account_mode text := public.rm_test_game_account_mode();
        route text := current_setting('request.path',true);
        verb text := current_setting('request.method',true);
BEGIN
 IF account_mode='player' THEN RETURN; END IF;
 IF route='/rpc/rm_test_game_account_mode' AND verb IN ('GET','POST') THEN RETURN; END IF;
 IF account_mode='isolated' AND auth.jwt()->>'aal'='aal2' THEN
   IF route='/rpc/rm_test_game_record_isolation' AND verb='POST' THEN RETURN; END IF;
   IF route IN ('/player_saves','/player_character_slots') AND verb IN ('GET','HEAD','POST','PATCH','DELETE') THEN RETURN; END IF;
 END IF;
 RAISE EXCEPTION 'Automation account data access is restricted' USING ERRCODE='42501';
END $$;