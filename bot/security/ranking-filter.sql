-- Draft: review and test before production. Registry must exist first.
begin;
create or replace function guardian_private.is_public_player(target uuid)
returns boolean language sql stable security definer
set search_path = pg_catalog
as $$ select not exists (select 1 from guardian_private.automation_accounts a where a.user_id = target) $$;
revoke all on function guardian_private.is_public_player(uuid) from public;
grant usage on schema guardian_private to anon, authenticated;
grant execute on function guardian_private.is_public_player(uuid) to anon, authenticated;
-- Registry table itself remains inaccessible.
create policy guardian_hide_automation_saves on public.player_saves
as restrictive for select to anon, authenticated
using (auth.uid() = user_id or guardian_private.is_public_player(user_id));
create policy guardian_hide_automation_slots on public.player_character_slots
as restrictive for select to anon, authenticated
using (auth.uid() = user_id or guardian_private.is_public_player(user_id));
-- Preview currently lacks pvp_ranking; run this block only where present.
do $policy$
begin
 if to_regclass('public.pvp_ranking') is not null then
 execute 'create policy guardian_hide_automation_pvp on public.pvp_ranking as restrictive for select to anon, authenticated using (guardian_private.is_public_player(user_id))';
 execute 'create policy guardian_no_automation_pvp_insert on public.pvp_ranking as restrictive for insert to anon, authenticated with check (guardian_private.is_public_player(user_id))';
 execute 'create policy guardian_no_automation_pvp_update on public.pvp_ranking as restrictive for update to anon, authenticated using (guardian_private.is_public_player(user_id)) with check (guardian_private.is_public_player(user_id))';
 end if;
end $policy$;
commit;
-- Does not cover SECURITY DEFINER ranking RPCs, presence, or shared economy.
-- Do not enable production bot accounts until those paths are reviewed.
