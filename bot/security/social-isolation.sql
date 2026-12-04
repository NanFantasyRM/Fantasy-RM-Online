-- Review in preview before applying. Requires automation registry.
begin;
create or replace function guardian_private.reject_mixed_accounts()
returns trigger language plpgsql security definer set search_path=pg_catalog as $$
declare a uuid; b uuid; sa boolean; sb boolean;
begin
 a := (to_jsonb(new)->>TG_ARGV[0])::uuid;
 b := (to_jsonb(new)->>TG_ARGV[1])::uuid;
 select exists(select 1 from guardian_private.automation_accounts where user_id=a) into sa;
 select exists(select 1 from guardian_private.automation_accounts where user_id=b) into sb;
 if sa <> sb then raise exception 'Interaction between synthetic and real accounts is prohibited'; end if;
 return new;
end $$;
revoke all on function guardian_private.reject_mixed_accounts() from public,anon,authenticated;
do $$
declare r record;
begin
 for r in select * from (values ('player_trades','player_a','player_b'),('player_friends','user_id','friend_id'),('party_invites','sender_id','receiver_id'),('private_messages','sender_id','receiver_id')) as t(tbl,a,b)
 loop
 if to_regclass('public.'||r.tbl) is not null then
 execute format('create trigger guardian_isolation before insert or update on public.%I for each row execute function guardian_private.reject_mixed_accounts(%L,%L)',r.tbl,r.a,r.b);
 end if;
 end loop;
end $$;
commit;
-- Does not isolate guild membership, direct party joins, mail, rewards or existing rows.
