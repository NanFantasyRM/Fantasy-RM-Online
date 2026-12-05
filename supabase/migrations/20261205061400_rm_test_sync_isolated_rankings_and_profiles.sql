DO $$ BEGIN IF to_regprocedure('bot_private.rm_game_is_automation(uuid)') IS NULL OR to_regclass('bot_private.messenger_tasks') IS NULL THEN RAISE EXCEPTION 'Expected existing test isolation and Messenger'; END IF; END $$;

CREATE OR REPLACE FUNCTION public.get_character_ranking()
 RETURNS TABLE(user_id uuid, slot integer, character_name text, class_name text, level integer, stage integer, power bigint, pet_level integer)
 LANGUAGE sql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
    SELECT
    ps.user_id,
    1::integer AS slot,
    ps.character_name,
    ps.class_name,
    COALESCE(ps.level, 1)::integer,
    COALESCE(ps.stage, 1)::integer,
    COALESCE(ps.power, 0)::bigint,
    COALESCE((
    SELECT MAX((pet->>'level')::integer)
    FROM jsonb_array_elements(
    CASE
    WHEN jsonb_typeof(ps.player->'pets') = 'array'
    THEN ps.player->'pets'
    ELSE '[]'::jsonb
    END
    ) AS pet
    WHERE (pet->>'level') ~ '^[0-9]+$'
    ), 0)::integer
    FROM public.player_saves ps
    WHERE auth.uid() IS NOT NULL AND NOT bot_private.rm_game_is_automation(auth.uid()) AND NOT bot_private.rm_game_is_automation(ps.user_id)

    UNION ALL

    SELECT
    pcs.user_id,
    pcs.slot::integer,
    pcs.player->>'name',
    pcs.player->>'cls',
    COALESCE((pcs.player->>'level')::integer, 1),
    COALESCE((pcs.player->>'stage')::integer, 1),
    COALESCE(
    (pcs.player->>'rankPower')::bigint,
    0
    ),
    COALESCE((
    SELECT MAX((pet->>'level')::integer)
    FROM jsonb_array_elements(
    CASE
    WHEN jsonb_typeof(pcs.player->'pets') = 'array'
    THEN pcs.player->'pets'
    ELSE '[]'::jsonb
    END
    ) AS pet
    WHERE (pet->>'level') ~ '^[0-9]+$'
    ), 0)::integer
    FROM public.player_character_slots pcs
    WHERE pcs.slot IN (2, 3) AND auth.uid() IS NOT NULL AND NOT bot_private.rm_game_is_automation(auth.uid()) AND NOT bot_private.rm_game_is_automation(pcs.user_id);
    $function$;

REVOKE ALL ON FUNCTION public.get_character_ranking() FROM PUBLIC,anon,authenticated;

GRANT EXECUTE ON FUNCTION public.get_character_ranking() TO authenticated;

CREATE OR REPLACE FUNCTION public.get_divine_tower_ranking()
 RETURNS TABLE(user_id uuid, slot integer, character_name text, class_name text, level integer, stage integer, power bigint, tower_floor integer)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$ select r.user_id,r.slot,r.character_name,r.class_name,r.level,r.stage,r.power, greatest(0,least(1000000,case when (p.player->>'divineFloor') ~ '^[0-9]{1,7}$' then (p.player->>'divineFloor')::integer-1 else 0 end)) from public.get_character_ranking() r join (select user_id,1 as slot,player from public.player_saves union all select user_id,slot::integer,player from public.player_character_slots where slot in (2,3)) p on p.user_id=r.user_id and p.slot=r.slot where auth.uid() is not null order by 8 desc,7 desc limit 50 $function$;

REVOKE ALL ON FUNCTION public.get_divine_tower_ranking() FROM PUBLIC,anon,authenticated;

GRANT EXECUTE ON FUNCTION public.get_divine_tower_ranking() TO authenticated;

CREATE OR REPLACE FUNCTION public.get_public_character_profile(p_user_id uuid, p_slot integer)
 RETURNS TABLE(character_name text, class_name text, level integer, stage integer, power bigint, player jsonb)
 LANGUAGE sql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
    SELECT
    ps.character_name,
    ps.class_name,
    COALESCE(ps.level, 1)::integer,
    COALESCE(ps.stage, 1)::integer,
    COALESCE(ps.power, 0)::bigint,
    jsonb_build_object(
    'cls', ps.player->'cls',
    'level', ps.player->'level',
    'hpMax', ps.player->'hpMax',
    'mpMax', ps.player->'mpMax',
    'atk', ps.player->'atk',
    'def', ps.player->'def',
    'str', ps.player->'str',
    'int', ps.player->'int',
    'agi', ps.player->'agi',
    'avatar', ps.player->'avatar',
    'equip', COALESCE(ps.player->'equip', '{}'::jsonb),
    'pets', COALESCE(ps.player->'pets', '[]'::jsonb),
    'activePetId', ps.player->'activePetId'
    )
    FROM public.player_saves ps
    WHERE ps.user_id = p_user_id AND auth.uid() IS NOT NULL AND NOT bot_private.rm_game_is_automation(auth.uid()) AND NOT bot_private.rm_game_is_automation(ps.user_id)
    AND p_slot = 1

    UNION ALL

    SELECT
    pcs.player->>'name',
    pcs.player->>'cls',
    COALESCE((pcs.player->>'level')::integer, 1),
    COALESCE((pcs.player->>'stage')::integer, 1),
    COALESCE((pcs.player->>'rankPower')::bigint, 0),
    jsonb_build_object(
    'cls', pcs.player->'cls',
    'level', pcs.player->'level',
    'hpMax', pcs.player->'hpMax',
    'mpMax', pcs.player->'mpMax',
    'atk', pcs.player->'atk',
    'def', pcs.player->'def',
    'str', pcs.player->'str',
    'int', pcs.player->'int',
    'agi', pcs.player->'agi',
    'avatar', pcs.player->'avatar',
    'equip', COALESCE(pcs.player->'equip', '{}'::jsonb),
    'pets', COALESCE(pcs.player->'pets', '[]'::jsonb),
    'activePetId', pcs.player->'activePetId'
    )
    FROM public.player_character_slots pcs
    WHERE pcs.user_id = p_user_id AND auth.uid() IS NOT NULL AND NOT bot_private.rm_game_is_automation(auth.uid()) AND NOT bot_private.rm_game_is_automation(pcs.user_id)
    AND pcs.slot = p_slot
    AND p_slot IN (2, 3);
    $function$;

REVOKE ALL ON FUNCTION public.get_public_character_profile(uuid,integer) FROM PUBLIC,anon,authenticated;

GRANT EXECUTE ON FUNCTION public.get_public_character_profile(uuid,integer) TO authenticated;

CREATE OR REPLACE FUNCTION public.get_public_player_profile(p_user_id uuid)
 RETURNS TABLE(character_name text, class_name text, level integer, stage integer, power bigint, player jsonb)
 LANGUAGE sql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
    SELECT
    ps.character_name,
    ps.class_name,
    COALESCE(ps.level, 1)::integer,
    COALESCE(ps.stage, 1)::integer,
    COALESCE(ps.power, 0)::bigint,
    jsonb_build_object(
    'cls', ps.player->'cls',
    'hpMax', ps.player->'hpMax',
    'mpMax', ps.player->'mpMax',
    'atk', ps.player->'atk',
    'def', ps.player->'def',
    'str', ps.player->'str',
    'int', ps.player->'int',
    'agi', ps.player->'agi',
    'avatar', ps.player->'avatar',
    'equip', COALESCE(
    ps.player->'equip',
    '{}'::jsonb
    ),
    'pets', COALESCE(
    ps.player->'pets',
    '[]'::jsonb
    ),
    'activePetId', ps.player->'activePetId'
    )
    FROM public.player_saves ps
    WHERE ps.user_id = p_user_id AND auth.uid() IS NOT NULL AND NOT bot_private.rm_game_is_automation(auth.uid()) AND NOT bot_private.rm_game_is_automation(ps.user_id)
    LIMIT 1;
    $function$;

REVOKE ALL ON FUNCTION public.get_public_player_profile(uuid) FROM PUBLIC,anon,authenticated;

GRANT EXECUTE ON FUNCTION public.get_public_player_profile(uuid) TO authenticated;

CREATE OR REPLACE FUNCTION public.search_players_by_nickname(p_nickname text)
 RETURNS TABLE(user_id uuid, character_name text, class_name text, level integer, power integer)
 LANGUAGE sql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
    select
    ps.user_id,
    ps.character_name,
    ps.class_name,
    ps.level,
    ps.power
    from public.player_saves ps
    where
    ps.user_id <> auth.uid() AND auth.uid() IS NOT NULL AND NOT bot_private.rm_game_is_automation(auth.uid()) AND NOT bot_private.rm_game_is_automation(ps.user_id)
    and ps.character_name ilike
    '%' || trim(p_nickname) || '%'
    order by ps.power desc
    limit 20;
    $function$;

REVOKE ALL ON FUNCTION public.search_players_by_nickname(text) FROM PUBLIC,anon,authenticated;

GRANT EXECUTE ON FUNCTION public.search_players_by_nickname(text) TO authenticated;
