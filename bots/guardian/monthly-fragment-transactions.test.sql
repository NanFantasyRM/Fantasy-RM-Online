BEGIN;
DO $$
DECLARE
  account_key uuid := gen_random_uuid();
  exchange_key uuid := gen_random_uuid();
  fragment_key uuid := gen_random_uuid();
  ledger_key text := 'account:' || account_key::text;
  response jsonb;
BEGIN
  INSERT INTO auth.users(id) VALUES (account_key);
  INSERT INTO public.player_saves(user_id, character_name, class_name, player)
  VALUES (account_key, 'Guardian fixture', 'Guerreiro', '{"gold":0}');
  PERFORM set_config('request.jwt.claim.sub', account_key::text, true);

  INSERT INTO public.rm_monthly_grants(id, account_id, slot, claim_day, kind, amount)
  VALUES (fragment_key, account_key, 1, current_date - 7, 'fragments', 80);
  INSERT INTO public.rm_monthly_grants(account_id, slot, claim_day, kind, amount)
  VALUES (account_key, 1, current_date - 7, 'fragments', 80)
  ON CONFLICT (account_id, claim_day) DO NOTHING;

  response := public.rm_monthly_calendar(1, 'exchange', exchange_key);
  IF (response->>'fragments')::integer IS DISTINCT FROM 0 THEN
    RAISE EXCEPTION 'Expected zero fragments after the exchange';
  END IF;
  PERFORM public.rm_monthly_calendar(1, 'exchange', exchange_key);
  PERFORM public.rm_seven_day_login(1, 1);

  IF (SELECT count(*) FROM public.bot_resource_transactions
      WHERE character_id = ledger_key) <> 2
    OR NOT EXISTS (SELECT 1 FROM public.bot_resource_transactions
      WHERE character_id = ledger_key AND resource = 'abysmalFragments'
        AND amount = 80 AND source_type = 'reward'
        AND source_ref = 'rm_monthly_grants:' || fragment_key::text)
    OR NOT EXISTS (SELECT 1 FROM public.bot_resource_transactions t
      JOIN public.rm_monthly_grants g ON t.source_ref = 'rm_monthly_grants:' || g.id::text
      WHERE t.character_id = ledger_key AND t.resource = 'abysmalFragments'
        AND t.amount = -80 AND t.source_type = 'purchase' AND g.exchange_id = exchange_key)
  THEN
    RAISE EXCEPTION 'Expected exactly one fragment credit and one exchange debit';
  END IF;

  BEGIN
    INSERT INTO public.rm_monthly_grants(account_id, slot, claim_day, kind, amount)
    VALUES (account_key, 1, current_date - 8, 'fragments', 10);
    RAISE EXCEPTION USING ERRCODE = 'P7777', MESSAGE = 'Roll back fixture grant';
  EXCEPTION WHEN SQLSTATE 'P7777' THEN
    NULL;
  END;

  IF EXISTS (SELECT 1 FROM public.bot_resource_transactions
    WHERE character_id = ledger_key AND amount = 10) THEN
    RAISE EXCEPTION 'Ledger entry survived rollback';
  END IF;

  IF has_function_privilege('authenticated', 'public.guardian_record_monthly_fragments()', 'EXECUTE')
    OR has_table_privilege('authenticated', 'public.bot_resource_transactions', 'INSERT')
    OR has_table_privilege('anon', 'public.bot_resource_transactions', 'INSERT') THEN
    RAISE EXCEPTION 'Unexpected browser write privilege';
  END IF;
END;
$$;
ROLLBACK;
