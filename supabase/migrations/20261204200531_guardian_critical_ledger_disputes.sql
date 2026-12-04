CREATE FUNCTION public.guardian_store_ledger_disputes()
RETURNS trigger LANGUAGE plpgsql SET search_path='' AS $$
BEGIN
  INSERT INTO public.bot_guardian_security_findings(report_period,account_id,character_slot,
    finding_type,subject,severity,observed_at,evidence)
  SELECT NEW.report_period,g.account_id,g.slot,'reward_ledger_mismatch',g.id::text,'crítico',
    t.created_at,jsonb_build_object('transaction_id',t.id,'grant_id',g.id,
      'ledger_amount',t.amount,'grant_amount',g.amount,'ledger_resource',t.resource,
      'grant_kind',g.kind,'ledger_character',t.character_id,'delivered_at',g.delivered_at)
  FROM public.bot_resource_transactions t
  JOIN public.rm_monthly_grants g ON g.id::text=split_part(t.source_ref,':',2)
  WHERE t.created_at > NEW.generated_at - interval '30 minutes'
    AND t.created_at <= NEW.generated_at
    AND split_part(t.source_ref,':',1) IN ('rm_monthly_delivery','rm_seven_day_login')
    AND (t.character_id IS DISTINCT FROM ('account:'||g.account_id::text||':slot:'||g.slot::text)
      OR t.amount IS DISTINCT FROM g.amount::numeric
      OR t.source_type <> 'reward'
      OR t.resource IS DISTINCT FROM CASE g.kind WHEN 'essence' THEN 'petCoins'
        WHEN 'sand' THEN 'petLimitSand' WHEN 'egg' THEN 'abyssalEgg' ELSE g.kind END
      OR g.delivered_at IS NULL)
  ON CONFLICT DO NOTHING;
  RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION public.guardian_store_ledger_disputes() FROM PUBLIC, anon, authenticated, service_role;
CREATE TRIGGER guardian_store_ledger_disputes AFTER INSERT ON public.bot_guardian_security_reports
FOR EACH ROW EXECUTE FUNCTION public.guardian_store_ledger_disputes();
