DO $$ DECLARE ddl text; revised text; BEGIN
 SELECT pg_get_functiondef('public.rm_test_game_record_isolation(text[],jsonb)'::regprocedure) INTO ddl;
 revised:=replace(ddl,'Banco confirmou o bloqueio das 9 rotas e ausência no ranking global.','Tabelas ausentes ficam pendentes de validação HTTP. O banco confirmou a proteção das rotas existentes e a ausência do personagem no ranking global.');
 IF revised=ddl THEN RAISE EXCEPTION 'Texto esperado do relatório não encontrado'; END IF;
 EXECUTE revised;
END $$;