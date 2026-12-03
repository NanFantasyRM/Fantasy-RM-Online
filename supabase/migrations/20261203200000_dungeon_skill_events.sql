-- DG em grupo: registra a última skill usada por cada jogador, para os aliados verem a animação.
alter table public.dungeon_player_states
  add column if not exists last_skill text,
  add column if not exists last_skill_at timestamptz;

create or replace function public.mark_dungeon_skill(p_session_id uuid, p_skill text)
returns void
language sql
security definer
set search_path = public, pg_temp
as $$
  update public.dungeon_player_states
     set last_skill = left(btrim(p_skill), 40),
         last_skill_at = now()
   where session_id = p_session_id
     and user_id = auth.uid();
$$;

revoke all on function public.mark_dungeon_skill(uuid, text) from public, anon;
grant execute on function public.mark_dungeon_skill(uuid, text) to authenticated;
