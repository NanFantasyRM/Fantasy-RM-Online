-- Avisos do servidor: quando alguém ganha equipamento, pet ou deusa Amarelo/Laranja/Abissal.
create table if not exists public.server_announcements (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid(),
  character_name text not null,
  kind text not null check (kind in ('equip','pet','goddess')),
  item_name text not null,
  rarity text not null check (rarity in ('Amarelo','Laranja','Abissal')),
  created_at timestamptz not null default now()
);
create index if not exists server_announcements_created_idx on public.server_announcements (created_at desc);

alter table public.server_announcements enable row level security;

drop policy if exists "announcements_read" on public.server_announcements;
create policy "announcements_read" on public.server_announcements
  for select to authenticated using (true);

drop policy if exists "announcements_insert_own" on public.server_announcements;
create policy "announcements_insert_own" on public.server_announcements
  for insert to authenticated with check (user_id = auth.uid());

-- Validação e limite contra spam: textos curtos e no máximo 15 avisos por jogador a cada 10 minutos.
create or replace function public.server_announcements_guard()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  new.user_id := auth.uid();
  new.created_at := now();
  new.character_name := left(btrim(new.character_name), 24);
  new.item_name := left(btrim(new.item_name), 60);
  if new.user_id is null or new.character_name = '' or new.item_name = '' then
    raise exception 'ANNOUNCEMENT_INVALID';
  end if;
  if (select count(*) from public.server_announcements a
      where a.user_id = new.user_id and a.created_at > now() - interval '10 minutes') >= 15 then
    raise exception 'ANNOUNCEMENT_RATE_LIMIT';
  end if;
  return new;
end
$$;

drop trigger if exists server_announcements_guard on public.server_announcements;
create trigger server_announcements_guard
  before insert on public.server_announcements
  for each row execute function public.server_announcements_guard();
