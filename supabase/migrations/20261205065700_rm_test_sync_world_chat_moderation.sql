CREATE TABLE public.game_admins (user_id uuid NOT NULL, admin_name text DEFAULT 'Administrador'::text NOT NULL, created_at timestamp with time zone DEFAULT now() NOT NULL, PRIMARY KEY (user_id), FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE);
ALTER TABLE public.game_admins ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.game_admins FROM PUBLIC,anon,authenticated;
CREATE TABLE public.player_punishments (user_id uuid NOT NULL, banned boolean DEFAULT false NOT NULL, ban_reason text, muted_until timestamp with time zone, updated_at timestamp with time zone DEFAULT now() NOT NULL, PRIMARY KEY (user_id), FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE);
ALTER TABLE public.player_punishments ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.player_punishments FROM PUBLIC,anon,authenticated;
CREATE TABLE public.portrait_frame_equipment (user_id uuid NOT NULL, slot smallint NOT NULL, frame_id text NOT NULL, updated_at timestamp with time zone DEFAULT now() NOT NULL, PRIMARY KEY (user_id, slot), CHECK (slot >= 1 AND slot <= 3), FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE);
ALTER TABLE public.portrait_frame_equipment ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.portrait_frame_equipment FROM PUBLIC,anon,authenticated;
CREATE TABLE public.admin_logs (id bigint GENERATED ALWAYS AS IDENTITY NOT NULL, admin_id uuid NOT NULL, target_user_id uuid, action text NOT NULL, details jsonb DEFAULT '{}'::jsonb NOT NULL, created_at timestamp with time zone DEFAULT now() NOT NULL, FOREIGN KEY (admin_id) REFERENCES auth.users(id), PRIMARY KEY (id), FOREIGN KEY (target_user_id) REFERENCES auth.users(id));
ALTER TABLE public.admin_logs ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.admin_logs FROM PUBLIC,anon,authenticated;
CREATE TABLE public.world_chat (id uuid DEFAULT gen_random_uuid() NOT NULL, user_id uuid NOT NULL, character_name text NOT NULL, level integer DEFAULT 1 NOT NULL, message text NOT NULL, is_admin boolean DEFAULT false NOT NULL, created_at timestamp with time zone DEFAULT now() NOT NULL, class_name text, avatar jsonb, frame_id text, char_slot smallint, CHECK (char_length(message) >= 1 AND char_length(message) <= 180), PRIMARY KEY (id), FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE);
ALTER TABLE public.world_chat ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.world_chat FROM PUBLIC,anon,authenticated;
CREATE OR REPLACE FUNCTION public.is_admin() RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO '' AS $function$ select exists ( select 1 from public.game_admins where user_id = auth.uid() AND NOT bot_private.rm_game_is_automation(auth.uid()) ); $function$;
REVOKE ALL ON FUNCTION public.is_admin() FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.is_admin() TO authenticated;
CREATE OR REPLACE FUNCTION public.get_my_sanctions() RETURNS TABLE(banned boolean, ban_reason text, muted_until timestamp with time zone) LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO '' AS $function$ select coalesce(p.banned, false), p.ban_reason, p.muted_until from (select auth.uid() as uid) u left join public.player_punishments p on p.user_id = u.uid; $function$;
REVOKE ALL ON FUNCTION public.get_my_sanctions() FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.get_my_sanctions() TO authenticated;
CREATE OR REPLACE FUNCTION public.force_chat_admin_status() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO '' AS $function$ begin new.is_admin := exists ( select 1 from public.game_admins where user_id = auth.uid() ); return new; end; $function$;
REVOKE ALL ON FUNCTION public.force_chat_admin_status() FROM PUBLIC,anon,authenticated;
CREATE OR REPLACE FUNCTION public.world_chat_fill_portrait() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO '' AS $function$ begin if new.class_name is not null and new.class_name not in ('Guerreiro','Mago','Arqueiro','Assassino') then new.class_name := null; end if; if new.avatar is not null and (jsonb_typeof(new.avatar) <> 'object' or octet_length(new.avatar::text) > 300) then new.avatar := null; end if; if new.frame_id = 'adm-exclusivo' and exists (select 1 from public.game_admins where user_id = auth.uid()) then return new; end if; new.frame_id := ( select e.frame_id from public.portrait_frame_equipment e where e.user_id = auth.uid() and e.slot = coalesce(new.char_slot, 1) and coalesce(new.char_slot, 1) between 1 and 3 ); return new; end $function$;
REVOKE ALL ON FUNCTION public.world_chat_fill_portrait() FROM PUBLIC,anon,authenticated;
CREATE OR REPLACE FUNCTION public.admin_mute_player(p_target uuid, p_minutes integer) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path TO '' AS $function$ begin if not public.is_admin() then raise exception 'ADMIN_ONLY'; end if; if p_minutes <= 0 or p_minutes > 525600 then raise exception 'INVALID_MUTE_TIME'; end if; insert into public.player_punishments ( user_id, muted_until, updated_at ) values ( p_target, now() + make_interval(mins => p_minutes), now() ) on conflict (user_id) do update set muted_until = now() + make_interval(mins => p_minutes), updated_at = now(); insert into public.admin_logs ( admin_id, target_user_id, action, details ) values ( auth.uid(), p_target, 'MUTE', jsonb_build_object( 'minutes', p_minutes ) ); end; $function$;
REVOKE ALL ON FUNCTION public.admin_mute_player(uuid,integer) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.admin_mute_player(uuid,integer) TO authenticated;
CREATE TRIGGER world_chat_admin_status BEFORE INSERT ON public.world_chat FOR EACH ROW EXECUTE FUNCTION public.force_chat_admin_status();
CREATE TRIGGER world_chat_portrait BEFORE INSERT ON public.world_chat FOR EACH ROW EXECUTE FUNCTION public.world_chat_fill_portrait();
CREATE FUNCTION bot_private.rm_world_chat_allowed()
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path='' AS $$
 SELECT auth.uid() IS NOT NULL AND NOT bot_private.rm_game_is_automation(auth.uid()) AND NOT EXISTS(
 SELECT 1 FROM public.player_punishments p WHERE p.user_id=auth.uid() AND (p.banned OR p.muted_until>now()));
$$;
REVOKE ALL ON FUNCTION bot_private.rm_world_chat_allowed() FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION bot_private.rm_world_chat_allowed() TO authenticated;
GRANT SELECT, INSERT, DELETE ON public.world_chat TO authenticated;
CREATE POLICY world_chat_read ON public.world_chat FOR SELECT TO authenticated
 USING (NOT bot_private.rm_game_is_automation(auth.uid()) AND NOT bot_private.rm_game_is_automation(user_id));
CREATE POLICY world_chat_send ON public.world_chat FOR INSERT TO authenticated
 WITH CHECK (user_id=auth.uid() AND bot_private.rm_world_chat_allowed());
CREATE POLICY world_chat_moderate ON public.world_chat FOR DELETE TO authenticated
 USING (public.is_admin());
NOTIFY pgrst,'reload schema';