ALTER TABLE public.bot_auth_accounts ADD COLUMN validation_until timestamptz;
CREATE OR REPLACE FUNCTION public.rm_test_game_account_mode()
RETURNS text LANGUAGE sql STABLE SECURITY DEFINER SET search_path='' AS $$
 SELECT coalesce((SELECT CASE
   WHEN b.enabled AND (b.validation_until IS NULL OR b.validation_until>now()) THEN 'isolated'
   ELSE 'disabled' END
   FROM public.bot_auth_accounts b WHERE b.auth_user_id=auth.uid() LIMIT 1),'player');
$$;