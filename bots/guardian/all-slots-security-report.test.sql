BEGIN;
DO $$
DECLARE
  uid uuid := gen_random_uuid();
  key_prefix text := 'account:' || uid::text || ':slot:';
  duplicate_id text := gen_random_uuid()::text;
  report jsonb;
BEGIN
  INSERT INTO auth.users(id) VALUES (uid);
  INSERT INTO public.player_saves(user_id,character_name,class_name,player)
    VALUES (uid,'Guardian Audit Fixture','Guerreiro','{"gold":10}');
  INSERT INTO public.player_character_slots(user_id,slot,player) VALUES
    (uid,2,jsonb_build_object('gold',1000,'bag',jsonb_build_array(jsonb_build_object('id',duplicate_id)))),
    (uid,3,jsonb_build_object('gold',20,'equip',jsonb_build_object('weapon',jsonb_build_object('id',duplicate_id))));
  INSERT INTO public.bot_resource_history(character_id,source_updated_at,resources)
    VALUES (key_prefix||'2',statement_timestamp()-interval '1 minute','{"gold":0}'),
           (key_prefix||'3',statement_timestamp()-interval '1 minute','{"gold":0}');
  INSERT INTO public.bot_resource_transactions(character_id,resource,amount,source_type,source_ref)
    VALUES (key_prefix||'2','gold',1000,'reward','fixture');
  PERFORM public.guardian_collect_resources();
  PERFORM public.guardian_analyze_resources();

  -- Existing reports can share the same period when this runs interactively.
  -- The outer transaction rolls back this fixture and restores existing rows.
  DELETE FROM public.bot_guardian_security_findings WHERE report_period =
    date_bin(interval '30 minutes',statement_timestamp(),timestamptz '2026-01-01 00:00 UTC');
  DELETE FROM public.bot_guardian_security_reports WHERE report_period =
    date_bin(interval '30 minutes',statement_timestamp(),timestamptz '2026-01-01 00:00 UTC');
  IF NOT public.guardian_generate_security_report() OR public.guardian_generate_security_report() THEN
    RAISE EXCEPTION 'Report must be created once per period';
  END IF;
  SELECT summary INTO report FROM public.bot_guardian_security_reports WHERE report_period =
    date_bin(interval '30 minutes',statement_timestamp(),timestamptz '2026-01-01 00:00 UTC');
  IF (SELECT count(DISTINCT character_id) FROM public.bot_resource_history
      WHERE character_id IN (key_prefix||'1',key_prefix||'2',key_prefix||'3')) <> 3
    OR NOT (report->'duplicateIds') @> jsonb_build_array(jsonb_build_object('item_id',duplicate_id,'copies',2))
    OR NOT (report->'unexplainedIncreases') @> jsonb_build_array(jsonb_build_object(
      'character_id',key_prefix||'3','field','gold','observed',20,'recorded',0))
    OR (report->'unexplainedIncreases') @> jsonb_build_array(jsonb_build_object(
      'character_id',key_prefix||'2','field','gold')) THEN
    RAISE EXCEPTION 'Guardian fixture failed: %', report;
  END IF;
END;
$$;
ROLLBACK;
