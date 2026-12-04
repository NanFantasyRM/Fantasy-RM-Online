CREATE TABLE bot_private.whatsapp_inbox (
  message_id text PRIMARY KEY CHECK (length(message_id) BETWEEN 1 AND 255),
  sender text NOT NULL CHECK (sender ~ '^[0-9]{5,20}$'),
  command text NOT NULL CHECK (command IN
    ('guardian.report','sentinel.status','tester.latest','bots.status','bots.report','bots.help')),
  received_at timestamptz NOT NULL DEFAULT clock_timestamp(),
  processed_at timestamptz
);
ALTER TABLE bot_private.whatsapp_inbox ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON bot_private.whatsapp_inbox FROM PUBLIC, anon, authenticated, service_role;

CREATE FUNCTION public.bot_whatsapp_enqueue(p_batch jsonb)
RETURNS integer LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE inserted integer;
BEGIN
  IF jsonb_typeof(p_batch) IS DISTINCT FROM 'array' THEN
    RAISE EXCEPTION 'Invalid message batch';
  END IF;
  IF jsonb_array_length(p_batch) > 200 THEN
    RAISE EXCEPTION 'Message batch exceeds limit';
  END IF;
  INSERT INTO bot_private.whatsapp_inbox(message_id, sender, command)
  SELECT m.id, m."from", m.command FROM jsonb_to_recordset(p_batch)
    AS m(id text, "from" text, command text)
  ON CONFLICT (message_id) DO NOTHING;
  GET DIAGNOSTICS inserted = ROW_COUNT;
  RETURN inserted;
END;
$$;
REVOKE ALL ON FUNCTION public.bot_whatsapp_enqueue(jsonb) FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.bot_whatsapp_enqueue(jsonb) TO service_role;
