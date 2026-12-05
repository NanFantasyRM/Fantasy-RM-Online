CREATE TABLE public.private_messages (
 id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
 sender_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
 receiver_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
 message text NOT NULL CHECK (char_length(message) BETWEEN 1 AND 300),
 created_at timestamptz NOT NULL DEFAULT now(),
 CHECK (sender_id <> receiver_id)
);
CREATE TABLE public.player_friends (
 user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
 friend_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
 status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','accepted')),
 created_at timestamptz NOT NULL DEFAULT now(),
 PRIMARY KEY(user_id,friend_id), CHECK (user_id<>friend_id)
);
ALTER TABLE public.private_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.player_friends ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.private_messages,public.player_friends FROM PUBLIC,anon,authenticated;
GRANT SELECT,INSERT ON public.private_messages TO authenticated;
GRANT SELECT,INSERT,DELETE ON public.player_friends TO authenticated;
GRANT UPDATE(status) ON public.player_friends TO authenticated;

CREATE POLICY whisper_isolation ON public.private_messages AS RESTRICTIVE FOR ALL TO authenticated
 USING (NOT bot_private.rm_game_is_automation(sender_id) AND NOT bot_private.rm_game_is_automation(receiver_id))
 WITH CHECK (NOT bot_private.rm_game_is_automation(sender_id) AND NOT bot_private.rm_game_is_automation(receiver_id));
CREATE POLICY whisper_read ON public.private_messages FOR SELECT TO authenticated
 USING ((SELECT auth.uid()) IN (sender_id,receiver_id));
CREATE POLICY whisper_send ON public.private_messages FOR INSERT TO authenticated
 WITH CHECK ((SELECT auth.uid())=sender_id);

CREATE POLICY friends_isolation ON public.player_friends AS RESTRICTIVE FOR ALL TO authenticated
 USING (NOT bot_private.rm_game_is_automation(user_id) AND NOT bot_private.rm_game_is_automation(friend_id))
 WITH CHECK (NOT bot_private.rm_game_is_automation(user_id) AND NOT bot_private.rm_game_is_automation(friend_id));
CREATE POLICY friends_read ON public.player_friends FOR SELECT TO authenticated
 USING ((SELECT auth.uid()) IN (user_id,friend_id));
CREATE POLICY friends_request ON public.player_friends FOR INSERT TO authenticated
 WITH CHECK ((SELECT auth.uid())=user_id AND status='pending');
CREATE POLICY friends_accept ON public.player_friends FOR UPDATE TO authenticated
 USING ((SELECT auth.uid())=friend_id AND status='pending')
 WITH CHECK ((SELECT auth.uid())=friend_id AND status='accepted');
CREATE POLICY friends_delete ON public.player_friends FOR DELETE TO authenticated
 USING ((SELECT auth.uid()) IN (user_id,friend_id));

CREATE FUNCTION public.get_my_friends()
RETURNS TABLE(user_id uuid, character_name text, class_name text, level integer, power integer)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path='' AS $$
 SELECT ps.user_id,ps.character_name,ps.class_name,ps.level,ps.power
 FROM public.player_friends f JOIN public.player_saves ps
 ON ps.user_id=CASE WHEN f.user_id=auth.uid() THEN f.friend_id ELSE f.user_id END
 WHERE auth.uid() IN (f.user_id,f.friend_id) AND f.status='accepted'
 AND NOT bot_private.rm_game_is_automation(f.user_id)
 AND NOT bot_private.rm_game_is_automation(f.friend_id)
 ORDER BY ps.character_name;
$$;
REVOKE ALL ON FUNCTION public.get_my_friends() FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.get_my_friends() TO authenticated;
NOTIFY pgrst,'reload schema';