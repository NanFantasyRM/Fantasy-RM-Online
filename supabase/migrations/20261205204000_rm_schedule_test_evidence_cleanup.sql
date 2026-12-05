create table bot_private.rm_evidence_cleanup_runs (
  id bigint generated always as identity primary key,
  digest bytea unique not null,
  dry_run boolean not null,
  created_at timestamptz not null default clock_timestamp(),
  redeemed_at timestamptz,
  request_id bigint
);
alter table bot_private.rm_evidence_cleanup_runs enable row level security;
revoke all on bot_private.rm_evidence_cleanup_runs from public,anon,authenticated;

create function bot_private.rm_evidence_cleanup_dispatch(p_dry_run boolean)
returns bigint language plpgsql security definer set search_path='' as $$
declare token text:=encode(extensions.gen_random_bytes(32),'hex');
result bigint;
run_id bigint;
begin
  insert into bot_private.rm_evidence_cleanup_runs(digest,dry_run)
    values(extensions.digest(token,'sha256'),p_dry_run) returning id into run_id;
  result:=net.http_post(
    url:='https://syowzuezyhpowklpyntl.supabase.co/functions/v1/rm-evidence-retention',
    headers:=jsonb_build_object('x-rm-cleanup-ticket',token,'content-type','application/json'),
    body:='{}'::jsonb, timeout_milliseconds:=30000
  );
  update bot_private.rm_evidence_cleanup_runs set request_id=result where id=run_id;
  return result;
end $$;

create function public.rm_evidence_cleanup_redeem(p_token text)
returns table(dry_run boolean) language sql security definer set search_path='' as $$
  update bot_private.rm_evidence_cleanup_runs r set redeemed_at=clock_timestamp()
  where p_token ~ '^[a-f0-9]{64}$' and r.digest=extensions.digest(p_token,'sha256')
    and r.redeemed_at is null and r.created_at>clock_timestamp()-interval '2 minutes'
  returning r.dry_run
$$;

revoke all on function bot_private.rm_evidence_cleanup_dispatch(boolean),
  public.rm_evidence_cleanup_redeem(text) from public,anon,authenticated;
grant execute on function public.rm_evidence_cleanup_redeem(text) to service_role;
notify pgrst,'reload schema';
