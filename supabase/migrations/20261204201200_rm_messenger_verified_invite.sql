CREATE TABLE bot_private.messenger_invites (email text PRIMARY KEY);
ALTER TABLE bot_private.messenger_invites ENABLE ROW LEVEL SECURITY;
CREATE FUNCTION public.rm_messenger_accept_invite()
RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
BEGIN
  WITH invite AS (
    DELETE FROM bot_private.messenger_invites i USING auth.users u
    WHERE lower(u.email)=i.email AND u.id=auth.uid() AND u.email_confirmed_at IS NOT NULL
    RETURNING u.id
  )
  INSERT INTO bot_private.messenger_admins SELECT id FROM invite ON CONFLICT DO NOTHING;
  RETURN public.rm_messenger_access(false);
END $$;
REVOKE ALL ON FUNCTION public.rm_messenger_accept_invite() FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.rm_messenger_accept_invite() TO authenticated;
