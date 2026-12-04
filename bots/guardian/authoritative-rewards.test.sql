BEGIN;
DO $$
DECLARE
  uid uuid := gen_random_uuid();
  exchange_id uuid := gen_random_uuid();
  slot_player jsonb;
  result jsonb;
BEGIN
  INSERT INTO auth.users(id) VALUES (uid);
  INSERT INTO public.player_saves(user_id,character_name,class_name,player)
    VALUES (uid,'Guardian Reward Fixture','Guerreiro','{"gold":50}');
  INSERT INTO public.player_character_slots(user_id,slot,player)
    VALUES (uid,2,'{"gold":75}');
  PERFORM set_config('request.jwt.claim.sub',uid::text,true);
  INSERT INTO public.rm_monthly_grants(account_id,slot,claim_day,kind,amount) VALUES
    (uid,2,current_date - 1,'gold',1000),
    (uid,2,current_date - 2,'stones',3),
    (uid,2,current_date - 3,'essence',2),
    (uid,2,current_date - 4,'sand',1),
    (uid,1,current_date - 5,'fragments',80);

  result := public.rm_monthly_calendar(2,'exchange',exchange_id);
  IF jsonb_array_length(result->'grants') <> 5 THEN
    RAISE EXCEPTION 'Expected five character deliveries';
  END IF;
  PERFORM public.rm_monthly_calendar(2,'exchange',exchange_id);
  PERFORM public.rm_seven_day_login(1,1);
  PERFORM public.rm_seven_day_login(1,1);
  SELECT player INTO slot_player FROM public.player_character_slots WHERE user_id=uid AND slot=2;
  IF NOT slot_player @> '{"gold":1075,"stones":3,"petCoins":2,"petLimitSand":1,"petEggs":[{"rar":"Abissal","invocationAbyssal":true}]}'::jsonb
    OR jsonb_array_length(slot_player->'petEggs') <> 1 THEN
    RAISE EXCEPTION 'Unexpected balances or egg contents on slot 2: %', slot_player;
  END IF;
  IF (SELECT (player->>'gold')::integer FROM public.player_saves WHERE user_id=uid) IS DISTINCT FROM 1050 THEN
    RAISE EXCEPTION 'Incorrect seven-day reward or cross-slot write';
  END IF;
  IF (SELECT count(*) FROM public.bot_resource_transactions WHERE character_id='account:'||uid||':slot:2') <> 5
    OR (SELECT count(*) FROM public.bot_resource_transactions WHERE character_id='account:'||uid||':slot:1') <> 1
    OR (SELECT coalesce(sum(amount),0) FROM public.bot_resource_transactions WHERE character_id='account:'||uid) <> 0 THEN
    RAISE EXCEPTION 'Unexpected transaction count or fragment balance';
  END IF;
  BEGIN
    UPDATE public.player_saves SET player = jsonb_set(player, '{monthlyGrantIds}', '[]')
    WHERE user_id = uid;
    RAISE EXCEPTION USING ERRCODE = 'P7777', MESSAGE = 'Stale save was accepted';
  EXCEPTION WHEN raise_exception THEN
    IF SQLERRM <> 'Salvamento desatualizado; recarregue o personagem' THEN RAISE; END IF;
  END;
  BEGIN
    UPDATE public.player_saves SET player = jsonb_set(player, '{monthlyGrantIds}',
      (player->'monthlyGrantIds') || jsonb_build_array(gen_random_uuid()))
    WHERE user_id = uid;
    RAISE EXCEPTION USING ERRCODE = 'P7777', MESSAGE = 'Forged marker was accepted';
  EXCEPTION WHEN raise_exception THEN
    IF SQLERRM <> 'Identificador de recompensa inválido' THEN RAISE; END IF;
  END;
  IF has_function_privilege('authenticated','public.rm_issue_login_grants(integer,integer)','EXECUTE')
    OR has_function_privilege('authenticated','public.rm_deliver_reward_grants(integer,boolean)','EXECUTE') THEN
    RAISE EXCEPTION 'Internal API exposed';
  END IF;
END;
$$;
ROLLBACK;
