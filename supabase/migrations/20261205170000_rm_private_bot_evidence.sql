INSERT INTO storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
VALUES ('rm-bot-evidence','rm-bot-evidence',false,10485760,ARRAY['image/png','video/webm']);

CREATE TABLE bot_private.rm_evidence_uploaders (
  bot text PRIMARY KEY CHECK (bot IN ('sentinel','tester')),
  user_id uuid NOT NULL UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE,
  expires_at timestamptz NOT NULL
);
ALTER TABLE bot_private.rm_evidence_uploaders ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON bot_private.rm_evidence_uploaders FROM PUBLIC,anon,authenticated;

CREATE FUNCTION public.rm_evidence_upload_allowed(p_name text)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path='' AS $$
  SELECT p_name ~ '^(sentinel|tester)/[0-9]+/[0-9]+/entry\.(png|webm)$'
     AND EXISTS (
       SELECT 1 FROM bot_private.rm_evidence_uploaders u
       WHERE u.user_id=auth.uid() AND u.expires_at>now()
         AND u.bot=split_part(p_name,'/',1)
     );
$$;
REVOKE ALL ON FUNCTION public.rm_evidence_upload_allowed(text) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.rm_evidence_upload_allowed(text) TO authenticated;

CREATE POLICY rm_evidence_insert ON storage.objects FOR INSERT TO authenticated
WITH CHECK (bucket_id='rm-bot-evidence' AND public.rm_evidence_upload_allowed(name));
CREATE POLICY rm_evidence_read ON storage.objects FOR SELECT TO authenticated
USING (bucket_id='rm-bot-evidence' AND public.rm_messenger_access(true)
       AND created_at>now()-interval '7 days');

CREATE FUNCTION public.rm_evidence_list(p_bot text)
RETURNS TABLE(path text, bot text, run_id text, attempt text, captured_at timestamptz, media_type text, result text)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path='' AS $$
  SELECT o.name, split_part(o.name,'/',1), split_part(o.name,'/',2),
         split_part(o.name,'/',3), o.created_at,
         CASE WHEN right(o.name,4)='.png' THEN 'image/png' ELSE 'video/webm' END,
         'passed'::text
  FROM storage.objects o
  WHERE public.rm_messenger_access(true) AND p_bot IN ('sentinel','tester')
    AND o.bucket_id='rm-bot-evidence' AND split_part(o.name,'/',1)=p_bot
    AND o.created_at>now()-interval '7 days'
  ORDER BY o.created_at DESC, o.name LIMIT 20;
$$;
REVOKE ALL ON FUNCTION public.rm_evidence_list(text) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.rm_evidence_list(text) TO authenticated;
