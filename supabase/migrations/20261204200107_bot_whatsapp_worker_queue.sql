ALTER TABLE bot_private.whatsapp_inbox ADD COLUMN delivery_state text NOT NULL DEFAULT 'pending'
  CHECK (delivery_state IN ('pending','sending','sent','review'));
ALTER TABLE bot_private.whatsapp_inbox ADD COLUMN claimed_at timestamptz;
CREATE INDEX whatsapp_inbox_pending_received ON bot_private.whatsapp_inbox (received_at)
  WHERE delivery_state='pending';

CREATE FUNCTION public.bot_whatsapp_claim()
RETURNS TABLE(message_id text,sender text,command text,reply text)
LANGUAGE sql SECURITY DEFINER SET search_path='' AS $$
  WITH candidate AS (
    SELECT i.message_id FROM bot_private.whatsapp_inbox i
    WHERE i.delivery_state='pending' AND i.received_at > now() - interval '23 hours'
    ORDER BY i.received_at LIMIT 1 FOR UPDATE SKIP LOCKED
  ), claimed AS (
    UPDATE bot_private.whatsapp_inbox i SET delivery_state='sending',claimed_at=clock_timestamp()
    FROM candidate c WHERE c.message_id=i.message_id RETURNING i.*
  ), latest AS (
    SELECT r.summary FROM public.bot_guardian_security_reports r ORDER BY r.report_period DESC LIMIT 1
  ), guardian AS (
    SELECT coalesce((SELECT format('Guardian RM · slots analisados: %s. IDs repetidos: %s. Aumentos a revisar: %s.',
      summary->>'scannedSlots',summary->>'duplicateIdCount',summary->>'unexplainedIncreaseCount') FROM latest),
      'Guardian RM · nenhum relatório disponível.') AS reply
  )
  SELECT i.message_id,i.sender,i.command,CASE i.command
    WHEN 'bots.help' THEN 'Fantasy RM · /guardian /sentinel /tester /status /relatorio /ajuda'
    WHEN 'guardian.report' THEN g.reply
    WHEN 'sentinel.status' THEN 'Sentinel RM · o status do monitor ainda não está conectado ao WhatsApp.'
    WHEN 'tester.latest' THEN 'Tester RM · os resultados do Playwright ainda não estão conectados ao WhatsApp.'
    ELSE g.reply || E'\nSentinel e Tester · status ainda não conectado.'
  END
  FROM claimed i CROSS JOIN guardian g;
$$;

CREATE FUNCTION public.bot_whatsapp_finish(p_id text,p_state text)
RETURNS boolean LANGUAGE sql SECURITY DEFINER SET search_path='' AS $$
  WITH updated AS (
    UPDATE bot_private.whatsapp_inbox SET delivery_state=p_state,processed_at=clock_timestamp()
    WHERE message_id=p_id AND delivery_state='sending' AND p_state IN ('sent','review')
    RETURNING message_id
  ) SELECT EXISTS (SELECT 1 FROM updated);
$$;
REVOKE ALL ON FUNCTION public.bot_whatsapp_claim(),public.bot_whatsapp_finish(text,text)
FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.bot_whatsapp_claim(),public.bot_whatsapp_finish(text,text) TO service_role;
