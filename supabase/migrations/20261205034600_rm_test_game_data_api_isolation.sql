DO $$
BEGIN
 IF EXISTS (SELECT 1 FROM pg_db_role_setting s, unnest(s.setconfig) c
       WHERE s.setrole='authenticator'::regrole AND c LIKE 'pgrst.db_pre_request=%') THEN
   RAISE EXCEPTION 'Existing Data API pre-request hook requires review';
 END IF;
 IF (SELECT count(*) FROM public.bot_auth_accounts WHERE bot_id IN ('sentinel','tester') AND auth_user_id IS NOT NULL)=0 THEN
   RAISE EXCEPTION 'Expected existing automation accounts on test';
 END IF;
END $$;

CREATE FUNCTION public.rm_test_game_account_mode()
RETURNS text LANGUAGE sql STABLE SECURITY DEFINER SET search_path='' AS $$
 SELECT coalesce((SELECT CASE WHEN b.enabled THEN 'isolated' ELSE 'disabled' END
   FROM public.bot_auth_accounts b WHERE b.auth_user_id=auth.uid() LIMIT 1),'player');
$$;
REVOKE ALL ON FUNCTION public.rm_test_game_account_mode() FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.rm_test_game_account_mode() TO authenticated;

CREATE FUNCTION public.rm_test_game_data_guard()
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE account_mode text := public.rm_test_game_account_mode();
        route text := current_setting('request.path',true);
        verb text := current_setting('request.method',true);
BEGIN
 IF account_mode='player' THEN RETURN; END IF;
 IF route='/rpc/rm_test_game_account_mode' AND verb IN ('GET','POST') THEN RETURN; END IF;
 IF account_mode='isolated' AND auth.jwt()->>'aal'='aal2'
    AND route IN ('/player_saves','/player_character_slots') AND verb IN ('GET','HEAD','POST','PATCH','DELETE')
 THEN RETURN; END IF;
 RAISE EXCEPTION 'Automation account data access is restricted' USING ERRCODE='42501';
END $$;
REVOKE ALL ON FUNCTION public.rm_test_game_data_guard() FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.rm_test_game_data_guard() TO anon,authenticated,service_role;

CREATE POLICY rm_test_bot_owned_save_write ON public.player_saves
AS RESTRICTIVE FOR ALL TO authenticated
USING (NOT bot_private.rm_game_is_automation(auth.uid()) OR user_id=auth.uid())
WITH CHECK (NOT bot_private.rm_game_is_automation(auth.uid()) OR user_id=auth.uid());
CREATE POLICY rm_test_bot_owned_slot_write ON public.player_character_slots
AS RESTRICTIVE FOR ALL TO authenticated
USING (NOT bot_private.rm_game_is_automation(auth.uid()) OR user_id=auth.uid())
WITH CHECK (NOT bot_private.rm_game_is_automation(auth.uid()) OR user_id=auth.uid());

CREATE POLICY rm_test_bot_no_storage ON storage.objects AS RESTRICTIVE FOR ALL TO authenticated
USING (NOT bot_private.rm_game_is_automation(auth.uid()))
WITH CHECK (NOT bot_private.rm_game_is_automation(auth.uid()));
CREATE POLICY rm_test_bot_no_realtime ON realtime.messages AS RESTRICTIVE FOR ALL TO authenticated
USING (NOT bot_private.rm_game_is_automation(auth.uid()))
WITH CHECK (NOT bot_private.rm_game_is_automation(auth.uid()));

ALTER ROLE authenticator SET pgrst.db_pre_request TO 'public.rm_test_game_data_guard';
NOTIFY pgrst,'reload config';