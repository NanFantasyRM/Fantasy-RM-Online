CREATE EXTENSION IF NOT EXISTS pg_net;

CREATE FUNCTION bot_private.whatsapp_worker_tick()
RETURNS bigint LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE token text;
BEGIN
  IF NOT EXISTS (SELECT 1 FROM bot_private.whatsapp_inbox
    WHERE delivery_state='pending' AND received_at > now() - interval '23 hours') THEN
    RETURN NULL;
  END IF;
  SELECT decrypted_secret INTO token FROM vault.decrypted_secrets WHERE name='whatsapp_worker_token';
  IF token IS NULL OR length(token) < 32 THEN
    RETURN NULL;
  END IF;
  RETURN net.http_post(
    url := 'https://syowzuezyhpowklpyntl.supabase.co/functions/v1/whatsapp-worker',
    headers := jsonb_build_object('Authorization','Bearer '||token,'Content-Type','application/json'),
    body := '{}'::jsonb, timeout_milliseconds := 25000);
END;
$$;
REVOKE ALL ON FUNCTION bot_private.whatsapp_worker_tick() FROM PUBLIC, anon, authenticated, service_role;
SELECT cron.schedule('bot-whatsapp-worker','* * * * *','select bot_private.whatsapp_worker_tick();');
