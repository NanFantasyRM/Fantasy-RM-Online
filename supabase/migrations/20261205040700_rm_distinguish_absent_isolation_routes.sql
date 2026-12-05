CREATE FUNCTION public.rm_test_game_record_isolation(p_ui text[],p_results jsonb)
RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE
  bot text; save_name text; route text; item jsonb;
  expected_ui text[] := ARRAY['friends','chat','pvp','guild','party','ranking','mail','monthly','loginRewards','world'];
  expected_api text[] := ARRAY['player_friends','world_chat','private_messages','pvp_ranking','guilds','player_trades','parties','dungeon_sessions','global_ranking'];
  previous_route text := current_setting('request.path',true);
  previous_verb text := current_setting('request.method',true);
  denied integer := 0;
  absent integer := 0;
BEGIN
 IF auth.jwt()->>'aal' IS DISTINCT FROM 'aal2' OR public.rm_test_game_account_mode()<>'isolated'
 THEN RAISE EXCEPTION 'Isolated AAL2 session required' USING ERRCODE='42501'; END IF;
 SELECT b.bot_id,p.character_name INTO bot,save_name FROM public.bot_auth_accounts b
 JOIN public.player_saves p ON p.user_id=b.auth_user_id
 WHERE b.auth_user_id=auth.uid() AND b.bot_id IN ('sentinel','tester');
 IF bot IS NULL THEN RAISE EXCEPTION 'Missing bot save' USING ERRCODE='42501'; END IF;
 IF coalesce(cardinality(p_ui),0)<>cardinality(expected_ui) OR NOT (p_ui @> expected_ui)
    OR jsonb_typeof(p_results) IS DISTINCT FROM 'object' OR NOT (p_results ?& expected_api)
    OR EXISTS(SELECT 1 FROM jsonb_object_keys(p_results) AS k(key) WHERE NOT (k.key=ANY(expected_api)))
 THEN RETURN false; END IF;
 IF EXISTS(SELECT 1 FROM public.global_ranking r WHERE r.character_name=save_name) THEN RETURN false; END IF;

 FOREACH route IN ARRAY expected_api LOOP
   item:=p_results->route;
   IF item->>'status'='403' AND item->>'code'='42501' THEN
     denied:=denied+1;
   ELSIF item->>'status'='404' AND item->>'code'='PGRST205'
      AND to_regclass('public.'||quote_ident(route)) IS NULL THEN
     absent:=absent+1;
   ELSE
     RETURN false;
   END IF;
   BEGIN
     PERFORM set_config('request.path','/'||route,true);
     PERFORM set_config('request.method','GET',true);
     PERFORM public.rm_test_game_data_guard();
     RETURN false;
   EXCEPTION WHEN insufficient_privilege THEN NULL; END;
 END LOOP;
 PERFORM set_config('request.path',coalesce(previous_route,''),true);
 PERFORM set_config('request.method',coalesce(previous_verb,''),true);
 PERFORM pg_advisory_xact_lock(hashtextextended(bot||':browser_isolation_v2',0));
 IF NOT EXISTS(SELECT 1 FROM public.bot_operational_events e WHERE e.bot_id=bot
    AND e.event_type='browser_isolation_verified' AND e.created_at>clock_timestamp()-interval '15 minutes')
 THEN
   INSERT INTO public.bot_operational_events(bot_id,event_type,severity,summary)
   VALUES(bot,'browser_isolation_verified','info',
    format('Sessão AAL2 de %s. Navegador registrou 10 telas restritas, %s rotas com HTTP 403 e %s ausentes com HTTP 404/PGRST205. Banco confirmou o bloqueio das 9 rotas e ausência no ranking global.',save_name,denied,absent));
 END IF;
 RETURN true;
END $$;
REVOKE ALL ON FUNCTION public.rm_test_game_record_isolation(text[],jsonb) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.rm_test_game_record_isolation(text[],jsonb) TO authenticated;
REVOKE ALL ON FUNCTION public.rm_test_game_record_isolation(text[],text[]) FROM PUBLIC,anon,authenticated;
NOTIFY pgrst,'reload schema';