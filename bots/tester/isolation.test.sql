BEGIN;
CREATE TEMP TABLE iso_target AS SELECT auth_user_id id FROM public.bot_auth_accounts WHERE bot_id='sentinel';
GRANT SELECT ON iso_target TO authenticated;
SELECT set_config('request.jwt.claims',jsonb_build_object('sub',(SELECT id FROM iso_target),'aal','aal2')::text,true);
SET LOCAL ROLE authenticated;
DO $$ BEGIN
 IF public.rm_test_game_account_mode()<>'disabled' THEN RAISE EXCEPTION 'Unexpected bot state'; END IF;
 PERFORM set_config('request.path','/player_saves',true);
 PERFORM set_config('request.method','GET',true);
 BEGIN PERFORM public.rm_test_game_data_guard(); RAISE EXCEPTION 'Disabled bot can access saves'; EXCEPTION WHEN insufficient_privilege THEN NULL; END;
END $$;
RESET ROLE;
UPDATE public.bot_auth_accounts SET enabled=true WHERE bot_id='sentinel';
SET LOCAL ROLE authenticated;
DO $$ DECLARE endpoint text; verb text; BEGIN
 IF public.rm_test_game_account_mode()<>'isolated' THEN RAISE EXCEPTION 'Incorrect bot mode'; END IF;
 FOREACH endpoint IN ARRAY ARRAY['/rpc/search_players_by_nickname','/player_friends','/world_chat','/private_messages','/pvp_ranking','/rpc/play_pvp_match','/guilds','/guild_members','/player_trades','/rpc/complete_player_trade','/parties','/party_members','/party_invites','/dungeon_sessions','/rpc/attack_dungeon_boss','/rpc/claim_dungeon_reward','/global_ranking','/guild_ranking','/rpc/rm_monthly_calendar','/rpc/claim_mail_item'] LOOP
  FOREACH verb IN ARRAY ARRAY['GET','POST','PATCH','DELETE'] LOOP
   PERFORM set_config('request.path',endpoint,true);PERFORM set_config('request.method',verb,true);
   BEGIN PERFORM public.rm_test_game_data_guard(); RAISE EXCEPTION 'Allowed % %',verb,endpoint; EXCEPTION WHEN insufficient_privilege THEN NULL; END;
  END LOOP;
 END LOOP;
 PERFORM set_config('request.path','/player_saves',true);PERFORM set_config('request.method','GET',true);
 PERFORM public.rm_test_game_data_guard();
 PERFORM set_config('request.jwt.claims',jsonb_build_object('sub',(SELECT id FROM iso_target),'aal','aal1')::text,true);
 BEGIN PERFORM public.rm_test_game_data_guard(); RAISE EXCEPTION 'AAL1 allowed'; EXCEPTION WHEN insufficient_privilege THEN NULL; END;
END $$;
SELECT 'PASS: 80 social/economy combinations denied; disabled and AAL1 denied; isolated saves allowed at AAL2' AS result;
ROLLBACK;