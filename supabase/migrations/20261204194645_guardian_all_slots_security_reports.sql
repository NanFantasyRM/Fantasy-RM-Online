CREATE OR REPLACE FUNCTION public.guardian_collect_resources()
RETURNS bigint LANGUAGE sql SET search_path = '' AS $$
  WITH saves AS (
    SELECT user_id, 1 AS slot, player FROM public.player_saves
    UNION ALL
    SELECT user_id, slot, player FROM public.player_character_slots
  ), inserted AS (
    INSERT INTO public.bot_resource_history(character_id, source_updated_at, resources)
    SELECT 'account:' || user_id::text || ':slot:' || slot::text, statement_timestamp(),
      (SELECT coalesce(jsonb_object_agg(key, value), '{}'::jsonb)
       FROM jsonb_each(saves.player)
       WHERE key IN ('gold','crystals','petCoins','stones','level','stage','xp','petLimitSand')
         AND jsonb_typeof(value) = 'number')
    FROM saves WHERE jsonb_typeof(player) = 'object'
    ON CONFLICT (character_id, source_updated_at) DO NOTHING
    RETURNING id
  )
  SELECT count(*) FROM inserted;
$$;

CREATE TABLE public.bot_guardian_security_reports (
  report_period timestamptz PRIMARY KEY,
  generated_at timestamptz NOT NULL DEFAULT statement_timestamp(),
  summary jsonb NOT NULL
);
ALTER TABLE public.bot_guardian_security_reports ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.bot_guardian_security_reports FROM PUBLIC, anon, authenticated, service_role;

CREATE FUNCTION public.guardian_generate_security_report()
RETURNS boolean LANGUAGE sql SET search_path = '' AS $$
  WITH saves AS (
    SELECT user_id, 1 AS slot, player FROM public.player_saves
    UNION ALL
    SELECT user_id, slot, player FROM public.player_character_slots
  ), items AS (
    SELECT s.user_id, s.slot, entry.item->>'id' AS item_id
    FROM saves s
    CROSS JOIN LATERAL (
      SELECT value AS item FROM jsonb_array_elements(
        CASE WHEN jsonb_typeof(s.player->'bag') = 'array' THEN s.player->'bag' ELSE '[]'::jsonb END)
      UNION ALL
      SELECT value FROM jsonb_each(
        CASE WHEN jsonb_typeof(s.player->'equip') = 'object' THEN s.player->'equip' ELSE '{}'::jsonb END)
      UNION ALL
      SELECT value FROM jsonb_array_elements(
        CASE WHEN jsonb_typeof(s.player->'petEggs') = 'array' THEN s.player->'petEggs' ELSE '[]'::jsonb END)
    ) entry
    WHERE jsonb_typeof(entry.item->'id') IN ('string', 'number')
      AND length(entry.item->>'id') BETWEEN 1 AND 200
  ), duplicates AS (
    SELECT item_id, count(*) AS copies,
      jsonb_agg(DISTINCT 'account:' || user_id::text || ':slot:' || slot::text) AS locations
    FROM items
    GROUP BY item_id HAVING count(*) > 1
  ), recent AS (
    SELECT DISTINCT ON (character_id) id, character_id, source_updated_at
    FROM public.bot_resource_history
    WHERE character_id LIKE 'account:%:slot:%'
    ORDER BY character_id, source_updated_at DESC, id DESC
  ), increases AS (
    SELECT r.character_id, c.field, c.current_value - c.previous_value AS observed,
      coalesce((SELECT sum(t.amount) FROM public.bot_resource_transactions t
        WHERE t.character_id = r.character_id AND t.resource = c.field
          AND t.created_at > previous.source_updated_at AND t.created_at <= r.source_updated_at),0) AS recorded
    FROM recent r JOIN public.bot_resource_changes c ON c.snapshot_id = r.id
    JOIN public.bot_resource_history previous ON previous.id = c.previous_snapshot_id
    WHERE c.current_value > c.previous_value
      AND c.field IN ('gold','crystals','petCoins','stones','xp','petLimitSand')
  ), unexplained AS (
    SELECT * FROM increases WHERE observed > greatest(recorded, 0)
  ), inserted AS (
    INSERT INTO public.bot_guardian_security_reports(report_period, summary)
    SELECT date_bin(INTERVAL '30 minutes', statement_timestamp(), TIMESTAMPTZ '2026-01-01 00:00 UTC'),
      jsonb_build_object(
        'scannedSlots', (SELECT count(*) FROM saves),
        'duplicateIdCount', (SELECT count(*) FROM duplicates),
        'unexplainedIncreaseCount', (SELECT count(*) FROM unexplained),
        'duplicateIds', (SELECT coalesce(jsonb_agg(to_jsonb(d) ORDER BY d.item_id), '[]'::jsonb)
          FROM (SELECT * FROM duplicates ORDER BY item_id LIMIT 100) d),
        'unexplainedIncreases', (SELECT coalesce(jsonb_agg(to_jsonb(u) ORDER BY u.character_id,u.field), '[]'::jsonb)
          FROM (SELECT * FROM unexplained ORDER BY character_id,field LIMIT 100) u))
    ON CONFLICT (report_period) DO NOTHING
    RETURNING report_period
  )
  SELECT EXISTS (SELECT 1 FROM inserted);
$$;

REVOKE ALL ON FUNCTION public.guardian_generate_security_report()
FROM PUBLIC, anon, authenticated, service_role;

SELECT cron.schedule('guardian-security-report', '15,45 * * * *',
  'select public.guardian_generate_security_report();');
