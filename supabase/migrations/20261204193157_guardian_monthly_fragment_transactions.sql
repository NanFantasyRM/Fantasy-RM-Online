-- The monthly fragment balance belongs to the account, across all character slots.
-- Character rewards still use the legacy save flow and are not authoritative here.
ALTER TABLE public.bot_resource_transactions
  DROP CONSTRAINT bot_resource_transactions_resource_check,
  ADD CONSTRAINT bot_resource_transactions_resource_check
    CHECK (resource IN ('gold', 'crystals', 'petCoins', 'stones', 'xp', 'abysmalFragments'));

CREATE FUNCTION public.guardian_record_monthly_fragments()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  INSERT INTO public.bot_resource_transactions
    (character_id, resource, amount, source_type, source_ref)
  VALUES
    ('account:' || NEW.account_id::text, 'abysmalFragments',
     CASE NEW.kind WHEN 'fragments' THEN NEW.amount ELSE -80 END,
     CASE NEW.kind WHEN 'fragments' THEN 'reward' ELSE 'purchase' END,
     'rm_monthly_grants:' || NEW.id::text);
  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.guardian_record_monthly_fragments()
FROM PUBLIC, anon, authenticated, service_role;

CREATE TRIGGER guardian_record_monthly_fragments
AFTER INSERT ON public.rm_monthly_grants
FOR EACH ROW WHEN (NEW.kind IN ('fragments', 'egg'))
EXECUTE FUNCTION public.guardian_record_monthly_fragments();
