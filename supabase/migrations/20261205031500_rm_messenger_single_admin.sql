CREATE TABLE bot_private.messenger_primary_admin (
  singleton boolean PRIMARY KEY DEFAULT true CHECK (singleton),
  user_id uuid UNIQUE NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  email text UNIQUE NOT NULL CHECK (email=lower(email))
);
ALTER TABLE bot_private.messenger_primary_admin ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.rm_messenger_access(p_require_mfa boolean DEFAULT true)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path='' AS $$
  SELECT EXISTS (
    SELECT 1 FROM bot_private.messenger_primary_admin a
    JOIN auth.users u ON u.id=a.user_id
    WHERE a.user_id=auth.uid() AND lower(u.email)=a.email AND u.email_confirmed_at IS NOT NULL
  ) AND (NOT p_require_mfa OR coalesce(auth.jwt()->>'aal'='aal2',false));
$$;

REVOKE ALL ON FUNCTION public.rm_messenger_accept_invite() FROM PUBLIC,anon,authenticated;
CREATE FUNCTION public.rm_messenger_recovery_allowed(p_email text)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path='' AS $$
  SELECT EXISTS (
    SELECT 1 FROM bot_private.messenger_primary_admin a
    JOIN auth.users u ON u.id=a.user_id
    WHERE a.email=lower(btrim(p_email)) AND lower(u.email)=a.email AND u.email_confirmed_at IS NOT NULL
  );
$$;
REVOKE ALL ON FUNCTION public.rm_messenger_recovery_allowed(text) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.rm_messenger_recovery_allowed(text) TO anon;
