CREATE OR REPLACE FUNCTION public.world_chat_fill_portrait()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE saved jsonb; saved_name text; saved_level integer; saved_class text;
BEGIN
 IF auth.uid() IS NULL OR NEW.user_id IS DISTINCT FROM auth.uid()
  OR bot_private.rm_game_is_automation(auth.uid()) THEN
  RAISE EXCEPTION 'World chat access denied' USING ERRCODE='42501';
 END IF;
 NEW.char_slot:=coalesce(NEW.char_slot,1);
 IF NEW.char_slot=1 THEN
  SELECT p.player,p.character_name,p.level,p.class_name INTO saved,saved_name,saved_level,saved_class
  FROM public.player_saves p WHERE p.user_id=auth.uid();
 ELSIF NEW.char_slot IN (2,3) THEN
  SELECT p.player,p.player->>'name',CASE WHEN p.player->>'level' ~ '^[0-9]{1,8}$' THEN (p.player->>'level')::integer END,p.player->>'cls'
  INTO saved,saved_name,saved_level,saved_class FROM public.player_character_slots p WHERE p.user_id=auth.uid() AND p.slot=NEW.char_slot;
 END IF;
 IF saved IS NULL OR nullif(btrim(saved_name),'') IS NULL THEN
  RAISE EXCEPTION 'Saved character required for world chat' USING ERRCODE='22023';
 END IF;
 NEW.character_name:=saved_name;
 NEW.level:=greatest(1,coalesce(saved_level,1));
 NEW.class_name:=left(coalesce(nullif(btrim(saved->>'classBranch'),''),nullif(btrim(saved->>'cls'),''),saved_class),80);
 NEW.avatar:=CASE WHEN jsonb_typeof(saved->'avatar')='object' AND octet_length((saved->'avatar')::text)<=300 THEN saved->'avatar' END;
 NEW.frame_id:=(SELECT e.frame_id FROM public.portrait_frame_equipment e WHERE e.user_id=auth.uid() AND e.slot=NEW.char_slot);
 RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION public.world_chat_fill_portrait() FROM PUBLIC,anon,authenticated;

INSERT INTO bot_private.messenger_messages(bot,direction,body,created_at)
SELECT 'guardian','bot',format('Relatório histórico (%s BRT) · %s',
 to_char(r.generated_at AT TIME ZONE 'America/Sao_Paulo','DD/MM/YYYY HH24:MI'), left(r.summary::text,8000)),r.generated_at
FROM public.bot_guardian_security_reports r
WHERE r.report_period='2026-12-04 19:30:00+00'
AND NOT EXISTS(SELECT FROM bot_private.messenger_messages m WHERE m.bot='guardian' AND m.owner_id IS NULL AND
 (m.created_at=r.generated_at OR m.body LIKE 'Relatório automático ('||to_char(r.generated_at AT TIME ZONE 'America/Sao_Paulo','DD/MM/YYYY HH24:MI')||' BRT)%'));