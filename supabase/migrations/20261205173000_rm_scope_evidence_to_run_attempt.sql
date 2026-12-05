alter table bot_private.rm_evidence_uploaders
add column allowed_run_id bigint, add column allowed_attempt integer;
create or replace function public.rm_evidence_upload_allowed(p_name text)
returns boolean language sql stable security definer set search_path='' as $$
 select exists (
 select 1 from bot_private.rm_evidence_uploaders u
 where u.user_id=auth.uid() and u.expires_at>now()
 and p_name in (
 concat(u.bot,'/',u.allowed_run_id,'/',u.allowed_attempt,'/entry.png'),
 concat(u.bot,'/',u.allowed_run_id,'/',u.allowed_attempt,'/entry.webm'))
 and u.allowed_run_id>0 and u.allowed_attempt>0);
$$;
