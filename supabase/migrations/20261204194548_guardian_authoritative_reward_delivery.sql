ALTER TABLE public.bot_resource_transactions
  DROP CONSTRAINT bot_resource_transactions_resource_check,
  ADD CONSTRAINT bot_resource_transactions_resource_check CHECK (resource IN
    ('gold', 'crystals', 'petCoins', 'stones', 'xp', 'abysmalFragments', 'petLimitSand', 'abyssalEgg'));

-- Preserve the existing calendar, eligibility, account locking and RPC contracts.
ALTER FUNCTION public.rm_monthly_calendar(integer, text, uuid) RENAME TO rm_issue_monthly_grants;
ALTER FUNCTION public.rm_seven_day_login(integer, integer) RENAME TO rm_issue_login_grants;
REVOKE ALL ON FUNCTION public.rm_issue_monthly_grants(integer, text, uuid),
  public.rm_issue_login_grants(integer, integer) FROM PUBLIC, anon, authenticated, service_role;

CREATE OR REPLACE FUNCTION public.rm_keep_monthly_grants()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE
  character_slot integer := CASE WHEN TG_TABLE_NAME = 'player_saves' THEN 1 ELSE (to_jsonb(NEW)->>'slot')::integer END;
BEGIN
  IF NOT (coalesce(NEW.player->'monthlyGrantIds', '[]'::jsonb) @>
          coalesce(OLD.player->'monthlyGrantIds', '[]'::jsonb)) THEN
    RAISE EXCEPTION 'Salvamento desatualizado; recarregue o personagem';
  END IF;
  IF EXISTS (
    SELECT 1 FROM jsonb_array_elements_text(coalesce(NEW.player->'monthlyGrantIds', '[]'::jsonb)) AS marker(id)
    WHERE NOT coalesce(OLD.player->'monthlyGrantIds', '[]'::jsonb) ? marker.id
      AND NOT EXISTS (SELECT 1 FROM public.rm_monthly_grants g
        WHERE g.id::text = marker.id AND g.account_id = NEW.user_id
          AND g.slot = character_slot AND g.delivered_at IS NOT NULL)
  ) THEN
    RAISE EXCEPTION 'Identificador de recompensa inválido';
  END IF;
  RETURN NEW;
END;
$$;

CREATE FUNCTION public.rm_deliver_reward_grants(p_slot integer, p_login boolean)
RETURNS jsonb LANGUAGE plpgsql SET search_path = '' AS $$
DECLARE
  v_account_id uuid := auth.uid();
  saved_player jsonb;
  grant_row public.rm_monthly_grants%ROWTYPE;
  grant_ids jsonb;
  balance numeric;
  resource_key text;
  ledger_key text := 'account:' || v_account_id::text || ':slot:' || p_slot::text;
  source_prefix text := CASE WHEN p_login THEN 'rm_seven_day_login:' ELSE 'rm_monthly_delivery:' END;
  changed boolean := false;
BEGIN
  IF v_account_id IS NULL OR p_slot IS NULL THEN
    RETURN '[]'::jsonb;
  END IF;

  -- The issuing RPC holds the account lock. The row lock also serializes
  -- delivery with ordinary saves of the selected character.
  IF p_slot = 1 THEN
    SELECT s.player INTO saved_player FROM public.player_saves s
      WHERE s.user_id = v_account_id FOR UPDATE;
  ELSE
    SELECT s.player INTO saved_player FROM public.player_character_slots s
      WHERE s.user_id = v_account_id AND s.slot = p_slot FOR UPDATE;
  END IF;
  IF saved_player IS NULL THEN
    RETURN '[]'::jsonb;
  END IF;

  grant_ids := coalesce(saved_player->'monthlyGrantIds', '[]'::jsonb);
  FOR grant_row IN
    SELECT g.* FROM public.rm_monthly_grants g
    WHERE g.account_id = v_account_id AND g.slot = p_slot
      AND g.delivered_at IS NULL AND g.kind <> 'fragments'
      AND p_login = EXISTS (SELECT 1 FROM public.rm_login_reward_claims c
        WHERE c.grant_id = g.id AND c.account_id = g.account_id)
    ORDER BY g.id FOR UPDATE
  LOOP
    resource_key := CASE grant_row.kind
      WHEN 'gold' THEN 'gold' WHEN 'stones' THEN 'stones'
      WHEN 'essence' THEN 'petCoins' WHEN 'sand' THEN 'petLimitSand'
      WHEN 'egg' THEN 'abyssalEgg'
    END;
    IF resource_key = 'abyssalEgg' THEN
      saved_player := jsonb_set(saved_player, '{petEggs}',
        coalesce(nullif(saved_player->'petEggs', 'null'::jsonb), '[]'::jsonb)
        || jsonb_build_array(jsonb_build_object('id', grant_row.id, 'rar', 'Abissal',
          'rc', 'abyssal', 'invocationAbyssal', true)));
    ELSE
      balance := coalesce(nullif(saved_player->>resource_key, '')::numeric, 0);
      saved_player := jsonb_set(saved_player, ARRAY[resource_key], to_jsonb(balance + grant_row.amount));
    END IF;
    IF NOT grant_ids ? grant_row.id::text THEN
      grant_ids := grant_ids || jsonb_build_array(grant_row.id);
    END IF;
    INSERT INTO public.bot_resource_transactions(character_id, resource, amount, source_type, source_ref)
      VALUES (ledger_key, resource_key, grant_row.amount, 'reward', source_prefix || grant_row.id::text);
    UPDATE public.rm_monthly_grants SET delivered_at = statement_timestamp() WHERE id = grant_row.id;
    changed := true;
  END LOOP;

  IF changed THEN
    saved_player := jsonb_set(saved_player, '{monthlyGrantIds}', grant_ids);
    IF p_slot = 1 THEN
      UPDATE public.player_saves SET player = saved_player, updated_at = statement_timestamp()
      WHERE user_id = v_account_id;
    ELSE
      UPDATE public.player_character_slots SET player = saved_player, updated_at = statement_timestamp()
      WHERE user_id = v_account_id AND slot = p_slot;
    END IF;
  END IF;

  -- Re-send previously delivered grants on retries for existing game clients.
  -- Clients use grant IDs to synchronize their in-memory state once.
  RETURN (SELECT coalesce(jsonb_agg(jsonb_build_object('id',g.id,'kind',g.kind,'amount',g.amount)
      ORDER BY t.id), '[]'::jsonb)
    FROM public.rm_monthly_grants g JOIN public.bot_resource_transactions t
      ON t.source_ref = source_prefix || g.id::text AND t.character_id = ledger_key
    WHERE g.account_id = v_account_id AND g.slot = p_slot
      AND grant_ids ? g.id::text);
END;
$$;
REVOKE ALL ON FUNCTION public.rm_deliver_reward_grants(integer, boolean)
FROM PUBLIC, anon, authenticated, service_role;

CREATE FUNCTION public.rm_monthly_calendar(p_slot integer, p_action text DEFAULT 'status', p_exchange uuid DEFAULT NULL)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE result jsonb;
BEGIN
  IF NOT coalesce(bot_private.game_mfa_allowed(), false) THEN
    RAISE EXCEPTION 'Autenticação adicional necessária';
  END IF;
  result := public.rm_issue_monthly_grants(p_slot, p_action, p_exchange);
  RETURN jsonb_set(result, '{grants}', public.rm_deliver_reward_grants(p_slot, false));
END;
$$;

CREATE FUNCTION public.rm_seven_day_login(p_slot integer DEFAULT NULL, p_day integer DEFAULT NULL)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE result jsonb;
BEGIN
  IF NOT coalesce(bot_private.game_mfa_allowed(), false) THEN
    RAISE EXCEPTION 'Autenticação adicional necessária';
  END IF;
  result := public.rm_issue_login_grants(p_slot, p_day);
  RETURN jsonb_set(result, '{grants}', public.rm_deliver_reward_grants(p_slot, true));
END;
$$;
REVOKE ALL ON FUNCTION public.rm_monthly_calendar(integer, text, uuid),
  public.rm_seven_day_login(integer, integer) FROM PUBLIC, anon, service_role;
GRANT EXECUTE ON FUNCTION public.rm_monthly_calendar(integer, text, uuid),
  public.rm_seven_day_login(integer, integer) TO authenticated;
