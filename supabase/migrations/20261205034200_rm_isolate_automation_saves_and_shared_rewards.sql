CREATE FUNCTION bot_private.rm_game_is_automation(p_user uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path='' AS $$
  SELECT EXISTS (SELECT 1 FROM public.bot_auth_accounts b WHERE b.auth_user_id=p_user);
$$;
REVOKE ALL ON FUNCTION bot_private.rm_game_is_automation(uuid) FROM PUBLIC,anon,authenticated;
GRANT USAGE ON SCHEMA bot_private TO anon,authenticated;
GRANT EXECUTE ON FUNCTION bot_private.rm_game_is_automation(uuid) TO anon,authenticated;

CREATE POLICY rm_test_isolated_save_reads ON public.player_saves
AS RESTRICTIVE FOR SELECT TO anon,authenticated USING (
 user_id=(SELECT auth.uid()) OR
 (NOT bot_private.rm_game_is_automation(user_id) AND NOT (SELECT bot_private.rm_game_is_automation(auth.uid())))
);
CREATE POLICY rm_test_isolated_slot_reads ON public.player_character_slots
AS RESTRICTIVE FOR SELECT TO anon,authenticated USING (
 user_id=(SELECT auth.uid()) OR
 (NOT bot_private.rm_game_is_automation(user_id) AND NOT (SELECT bot_private.rm_game_is_automation(auth.uid())))
);

CREATE FUNCTION bot_private.rm_game_reject_bot_reward()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
BEGIN
 IF bot_private.rm_game_is_automation(NEW.account_id) THEN
   RAISE EXCEPTION 'Automation accounts cannot receive shared rewards' USING ERRCODE='42501';
 END IF;
 RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION bot_private.rm_game_reject_bot_reward() FROM PUBLIC;
CREATE TRIGGER rm_test_isolated_monthly_grants BEFORE INSERT OR UPDATE ON public.rm_monthly_grants
FOR EACH ROW EXECUTE FUNCTION bot_private.rm_game_reject_bot_reward();
CREATE TRIGGER rm_test_isolated_login_claims BEFORE INSERT OR UPDATE ON public.rm_login_reward_claims
FOR EACH ROW EXECUTE FUNCTION bot_private.rm_game_reject_bot_reward();