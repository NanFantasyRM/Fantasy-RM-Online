CREATE TABLE bot_private.messenger_worker_credentials (
 bot text PRIMARY KEY CHECK (bot IN ('sentinel','tester')),
 digest bytea UNIQUE NOT NULL CHECK (octet_length(digest)=32),
 expires_at timestamptz NOT NULL
);
ALTER TABLE bot_private.messenger_worker_credentials ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON bot_private.messenger_worker_credentials FROM PUBLIC,anon,authenticated;

CREATE FUNCTION public.rm_preview_worker_configure(p_bot text,p_sha256 text DEFAULT NULL)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
BEGIN
 IF NOT public.rm_messenger_access() THEN RAISE EXCEPTION 'Access denied' USING ERRCODE='42501'; END IF;
 IF p_bot IS NULL OR p_bot NOT IN ('sentinel','tester') THEN RAISE EXCEPTION 'Invalid bot' USING ERRCODE='22023'; END IF;
 IF p_sha256 IS NULL THEN DELETE FROM bot_private.messenger_worker_credentials WHERE bot=p_bot;
 ELSIF p_sha256 ~ '^[a-f0-9]{64}$' THEN
  INSERT INTO bot_private.messenger_worker_credentials VALUES(p_bot,decode(p_sha256,'hex'),clock_timestamp()+interval '24 hours')
  ON CONFLICT(bot) DO UPDATE SET digest=EXCLUDED.digest,expires_at=EXCLUDED.expires_at;
 ELSE RAISE EXCEPTION 'Invalid digest' USING ERRCODE='22023'; END IF;
END $$;
CREATE FUNCTION bot_private.rm_preview_worker_identity()
RETURNS text LANGUAGE sql STABLE SECURITY DEFINER SET search_path='' AS $$
 SELECT c.bot FROM bot_private.messenger_worker_credentials c
 CROSS JOIN LATERAL (SELECT current_setting('request.headers',true)::jsonb->>'x-rm-worker-token' AS token) h
 WHERE c.expires_at>now() AND h.token ~ '^[a-f0-9]{64}$' AND c.digest=extensions.digest(h.token,'sha256');
$$;
CREATE FUNCTION public.rm_preview_worker_claim()
RETURNS TABLE(id uuid,lease uuid)
LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE worker text:=bot_private.rm_preview_worker_identity();
BEGIN
 IF worker IS NULL THEN RAISE EXCEPTION 'Worker denied' USING ERRCODE='42501'; END IF;
 RETURN QUERY SELECT x.id,x.lease FROM public.rm_messenger_preview_claim(worker) x;
END $$;
CREATE FUNCTION public.rm_preview_worker_finish(p_id uuid,p_lease uuid,p_ok boolean,p_evidence text)
RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE worker text:=bot_private.rm_preview_worker_identity();
BEGIN
 IF worker IS NULL THEN RAISE EXCEPTION 'Worker denied' USING ERRCODE='42501'; END IF;
 IF NOT EXISTS(SELECT 1 FROM bot_private.messenger_tasks t WHERE t.id=p_id AND t.bot=worker AND t.kind='preview_status') THEN RETURN false; END IF;
 RETURN public.rm_messenger_preview_finish(p_id,p_lease,p_ok,p_evidence);
END $$;
REVOKE ALL ON FUNCTION public.rm_preview_worker_configure(text,text),public.rm_preview_worker_claim(),public.rm_preview_worker_finish(uuid,uuid,boolean,text),bot_private.rm_preview_worker_identity() FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.rm_preview_worker_configure(text,text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.rm_preview_worker_claim(),public.rm_preview_worker_finish(uuid,uuid,boolean,text) TO anon;
NOTIFY pgrst,'reload schema';