CREATE TABLE public.bot_guardian_security_findings (
  report_period timestamptz NOT NULL REFERENCES public.bot_guardian_security_reports(report_period),
  account_id uuid NOT NULL,
  character_slot smallint NOT NULL CHECK (character_slot BETWEEN 1 AND 3),
  reported_character_id text,
  finding_type text NOT NULL,
  subject text NOT NULL,
  severity text NOT NULL CHECK (severity IN ('baixo','moderado','alto','crítico')),
  observed_at timestamptz NOT NULL,
  evidence jsonb NOT NULL,
  PRIMARY KEY (report_period, account_id, character_slot, finding_type, subject)
);
ALTER TABLE public.bot_guardian_security_findings ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.bot_guardian_security_findings FROM PUBLIC, anon, authenticated, service_role;

CREATE FUNCTION public.guardian_store_security_findings()
RETURNS trigger LANGUAGE plpgsql SET search_path = '' AS $$
BEGIN
  WITH candidates AS (
    SELECT entry->>'character_id' AS location, 'unreconciled_increase' AS kind,
      entry->>'field' AS subject, 'baixo' AS severity, entry AS evidence
    FROM jsonb_array_elements(NEW.summary->'unexplainedIncreases') entry
    UNION ALL
    SELECT loc.value, 'repeated_item_id', entry->>'item_id',
      CASE WHEN jsonb_array_length(entry->'locations') > 1 THEN 'alto' ELSE 'moderado' END, entry
    FROM jsonb_array_elements(NEW.summary->'duplicateIds') entry
    CROSS JOIN LATERAL jsonb_array_elements_text(entry->'locations') loc(value)
  ), parsed AS (
    SELECT *, split_part(location, ':', 2)::uuid AS account,
      split_part(location, ':', 4)::smallint AS slot
    FROM candidates
    WHERE location ~ '^account:[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}:slot:[1-3]$'
  ), saves AS (
    SELECT user_id, 1 AS slot, player FROM public.player_saves
    UNION ALL SELECT user_id, slot, player FROM public.player_character_slots
  )
  INSERT INTO public.bot_guardian_security_findings(report_period, account_id, character_slot,
    reported_character_id, finding_type, subject, severity, observed_at, evidence)
  SELECT NEW.report_period, p.account, p.slot, left(s.player->>'characterId', 200),
    p.kind, p.subject, p.severity, coalesce(snapshot.source_updated_at, NEW.generated_at),
    p.evidence || jsonb_strip_nulls(jsonb_build_object('snapshot_id',snapshot.id,
      'previous_snapshot_id',snapshot.previous_id,'previous_value',snapshot.previous_value,
      'current_value',snapshot.current_value))
  FROM parsed p LEFT JOIN saves s ON s.user_id = p.account AND s.slot = p.slot
  LEFT JOIN LATERAL (
    SELECT h.id,h.source_updated_at,c.previous_snapshot_id AS previous_id,
      c.previous_value,c.current_value
    FROM public.bot_resource_history h JOIN public.bot_resource_changes c ON c.snapshot_id=h.id
    WHERE p.kind='unreconciled_increase' AND h.character_id=p.location
      AND h.source_updated_at <= NEW.generated_at AND c.field=p.subject
    ORDER BY h.source_updated_at DESC,h.id DESC LIMIT 1
  ) snapshot ON true
  ON CONFLICT DO NOTHING;
  RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION public.guardian_store_security_findings() FROM PUBLIC, anon, authenticated, service_role;

CREATE TRIGGER guardian_store_security_findings AFTER INSERT ON public.bot_guardian_security_reports
FOR EACH ROW EXECUTE FUNCTION public.guardian_store_security_findings();
