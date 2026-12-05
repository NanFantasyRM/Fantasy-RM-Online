DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM cron.job WHERE jobname='guardian-security-report') THEN
    RAISE EXCEPTION 'Guardian test scheduler is required';
  END IF;
END $$;

CREATE TABLE bot_private.messenger_operational_deliveries (
  event_id uuid PRIMARY KEY REFERENCES public.bot_operational_events(id) ON DELETE CASCADE,
  message_id bigint UNIQUE NOT NULL REFERENCES bot_private.messenger_messages(id) ON DELETE CASCADE
);
ALTER TABLE bot_private.messenger_operational_deliveries ENABLE ROW LEVEL SECURITY;

CREATE FUNCTION bot_private.rm_messenger_publish_operational_event()
RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE
  delivery_id bigint;
BEGIN
  INSERT INTO bot_private.messenger_messages(bot,direction,body,created_at)
  VALUES (NEW.bot_id,'bot',format('[%s] %s · %s', NEW.severity, NEW.event_type, NEW.summary),NEW.created_at)
  RETURNING id INTO delivery_id;
  INSERT INTO bot_private.messenger_operational_deliveries(event_id,message_id)
  VALUES (NEW.id,delivery_id);
  RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION bot_private.rm_messenger_publish_operational_event() FROM PUBLIC;
CREATE TRIGGER rm_messenger_operational_event
AFTER INSERT ON public.bot_operational_events
FOR EACH ROW WHEN (NEW.bot_id IN ('guardian','sentinel','tester'))
EXECUTE FUNCTION bot_private.rm_messenger_publish_operational_event();
