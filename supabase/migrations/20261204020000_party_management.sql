-- Grupo nas Dungeons: privacidade do grupo, pedidos de entrada, líder pode remover/transferir,
-- retrato (aparência + moldura) dos integrantes.

-- 1) Privacidade: open = qualquer um entra; approval = pede e o líder aceita; invite = só convidados
alter table public.parties
  add column if not exists privacy text not null default 'approval';
do $$ begin
  alter table public.parties add constraint parties_privacy_chk check (privacy in ('open','approval','invite'));
exception when duplicate_object then null; end $$;

-- 1b) Dungeon escolhida pelo líder (índice de dungeonBosses; null = não definida)
alter table public.parties
  add column if not exists target_boss smallint;
do $$ begin
  alter table public.parties add constraint parties_target_boss_chk check (target_boss is null or target_boss between 0 and 30);
exception when duplicate_object then null; end $$;

-- 2) Retrato dos integrantes
alter table public.party_members
  add column if not exists avatar jsonb,
  add column if not exists char_slot smallint,
  add column if not exists frame_id text;

-- 3) Pedidos para entrar
create table if not exists public.party_join_requests (
  id uuid primary key default gen_random_uuid(),
  party_id uuid not null references public.parties(id) on delete cascade,
  user_id uuid not null default auth.uid(),
  character_name text not null,
  class_name text,
  level integer not null default 1,
  power integer not null default 0,
  avatar jsonb,
  char_slot smallint,
  frame_id text,
  status text not null default 'pending' check (status in ('pending','approved','rejected')),
  created_at timestamptz not null default now(),
  unique (party_id, user_id)
);
alter table public.party_join_requests enable row level security;

-- Moldura vem do servidor (moldura equipada no slot do personagem); aparência só com formato válido
create or replace function public.party_fill_portrait()
returns trigger language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if new.avatar is not null and (jsonb_typeof(new.avatar) <> 'object' or octet_length(new.avatar::text) > 300) then
    new.avatar := null;
  end if;
  new.character_name := left(btrim(new.character_name), 24);
  new.frame_id := (select e.frame_id from public.portrait_frame_equipment e
                    where e.user_id = new.user_id and e.slot = coalesce(new.char_slot, 1)
                      and coalesce(new.char_slot, 1) between 1 and 3);
  return new;
end $$;
drop trigger if exists party_members_portrait on public.party_members;
create trigger party_members_portrait before insert or update of avatar, char_slot, character_name on public.party_members
  for each row execute function public.party_fill_portrait();
drop trigger if exists party_requests_portrait on public.party_join_requests;
create trigger party_requests_portrait before insert on public.party_join_requests
  for each row execute function public.party_fill_portrait();

drop policy if exists "requests_select" on public.party_join_requests;
create policy "requests_select" on public.party_join_requests for select to authenticated
  using (user_id = auth.uid() or exists (select 1 from public.parties p where p.id = party_id and p.leader_id = auth.uid()));
drop policy if exists "requests_insert" on public.party_join_requests;
create policy "requests_insert" on public.party_join_requests for insert to authenticated
  with check (user_id = auth.uid() and status = 'pending'
    and exists (select 1 from public.parties p where p.id = party_id and p.privacy = 'approval'));
drop policy if exists "requests_update_leader" on public.party_join_requests;
create policy "requests_update_leader" on public.party_join_requests for update to authenticated
  using (exists (select 1 from public.parties p where p.id = party_id and p.leader_id = auth.uid()))
  with check (exists (select 1 from public.parties p where p.id = party_id and p.leader_id = auth.uid()));
drop policy if exists "requests_delete" on public.party_join_requests;
create policy "requests_delete" on public.party_join_requests for delete to authenticated
  using (user_id = auth.uid() or exists (select 1 from public.parties p where p.id = party_id and p.leader_id = auth.uid()));

-- 4) Entrar no grupo: líder, grupo aberto, convite pendente ou pedido aprovado
drop policy if exists "player join party" on public.party_members;
create policy "player join party" on public.party_members for insert to authenticated
  with check (user_id = auth.uid() and (
    exists (select 1 from public.parties p where p.id = party_id and (p.leader_id = auth.uid() or p.privacy = 'open'))
    or exists (select 1 from public.party_invites i where i.party_id = party_members.party_id and i.receiver_id = auth.uid() and i.status = 'pending')
    or exists (select 1 from public.party_join_requests r where r.party_id = party_members.party_id and r.user_id = auth.uid() and r.status = 'approved')
  ));

-- 5) Líder remove integrantes e edita o grupo (privacidade / passar liderança para um integrante)
drop policy if exists "leader remove member" on public.party_members;
create policy "leader remove member" on public.party_members for delete to authenticated
  using (exists (select 1 from public.parties p where p.id = party_id and p.leader_id = auth.uid()));
drop policy if exists "leader update party" on public.parties;
create policy "leader update party" on public.parties for update to authenticated
  using (leader_id = auth.uid())
  with check (exists (select 1 from public.party_members m where m.party_id = parties.id and m.user_id = parties.leader_id));

-- Líder aceita pedido: coloca o jogador no grupo na hora (respeita o limite de 4 do grupo)
create or replace function public.approve_party_request(p_request uuid)
returns void language plpgsql security definer set search_path = public, pg_temp as $$
declare r public.party_join_requests;
begin
  select * into r from public.party_join_requests where id = p_request;
  if r.id is null then raise exception 'REQUEST_NOT_FOUND'; end if;
  if not exists (select 1 from public.parties p where p.id = r.party_id and p.leader_id = auth.uid()) then
    raise exception 'NOT_LEADER';
  end if;
  if exists (select 1 from public.party_members m where m.user_id = r.user_id) then
    delete from public.party_join_requests where id = r.id;
    raise exception 'ALREADY_IN_PARTY';
  end if;
  insert into public.party_members (party_id, user_id, character_name, class_name, level, power, role, avatar, char_slot)
    values (r.party_id, r.user_id, r.character_name, r.class_name, r.level, r.power, 'member', r.avatar, r.char_slot);
  delete from public.party_join_requests where id = r.id;
end $$;
revoke all on function public.approve_party_request(uuid) from public, anon;
grant execute on function public.approve_party_request(uuid) to authenticated;

-- =====================================================================
-- 6) Raid do Boss Mundial: mesmas regras do grupo (privacidade, pedidos, convites, retrato)
alter table public.raids
  add column if not exists privacy text not null default 'approval';
do $$ begin
  alter table public.raids add constraint raids_privacy_chk check (privacy in ('open','approval','invite'));
exception when duplicate_object then null; end $$;

alter table public.raid_members
  add column if not exists avatar jsonb,
  add column if not exists char_slot smallint,
  add column if not exists frame_id text;

create table if not exists public.raid_join_requests (
  id uuid primary key default gen_random_uuid(),
  raid_id uuid not null references public.raids(id) on delete cascade,
  user_id uuid not null default auth.uid(),
  character_name text not null,
  class_name text,
  level integer not null default 1,
  power integer not null default 0,
  avatar jsonb,
  char_slot smallint,
  frame_id text,
  status text not null default 'pending' check (status in ('pending','approved','rejected')),
  created_at timestamptz not null default now(),
  unique (raid_id, user_id)
);
alter table public.raid_join_requests enable row level security;

create table if not exists public.raid_invites (
  id uuid primary key default gen_random_uuid(),
  raid_id uuid not null references public.raids(id) on delete cascade,
  sender_id uuid not null default auth.uid(),
  receiver_id uuid not null,
  status text not null default 'pending' check (status in ('pending','accepted','declined')),
  created_at timestamptz not null default now()
);
alter table public.raid_invites enable row level security;

drop trigger if exists raid_members_portrait on public.raid_members;
create trigger raid_members_portrait before insert or update of avatar, char_slot, character_name on public.raid_members
  for each row execute function public.party_fill_portrait();
drop trigger if exists raid_requests_portrait on public.raid_join_requests;
create trigger raid_requests_portrait before insert on public.raid_join_requests
  for each row execute function public.party_fill_portrait();

drop policy if exists "raid_requests_select" on public.raid_join_requests;
create policy "raid_requests_select" on public.raid_join_requests for select to authenticated
  using (user_id = auth.uid() or exists (select 1 from public.raids r where r.id = raid_id and r.leader_id = auth.uid()));
drop policy if exists "raid_requests_insert" on public.raid_join_requests;
create policy "raid_requests_insert" on public.raid_join_requests for insert to authenticated
  with check (user_id = auth.uid() and status = 'pending'
    and exists (select 1 from public.raids r where r.id = raid_id and r.privacy = 'approval'));
drop policy if exists "raid_requests_update_leader" on public.raid_join_requests;
create policy "raid_requests_update_leader" on public.raid_join_requests for update to authenticated
  using (exists (select 1 from public.raids r where r.id = raid_id and r.leader_id = auth.uid()))
  with check (exists (select 1 from public.raids r where r.id = raid_id and r.leader_id = auth.uid()));
drop policy if exists "raid_requests_delete" on public.raid_join_requests;
create policy "raid_requests_delete" on public.raid_join_requests for delete to authenticated
  using (user_id = auth.uid() or exists (select 1 from public.raids r where r.id = raid_id and r.leader_id = auth.uid()));

-- Convites: só o líder convida; quem recebe vê, aceita ou recusa
drop policy if exists "raid_invites_select" on public.raid_invites;
create policy "raid_invites_select" on public.raid_invites for select to authenticated
  using (sender_id = auth.uid() or receiver_id = auth.uid());
drop policy if exists "raid_invites_insert" on public.raid_invites;
create policy "raid_invites_insert" on public.raid_invites for insert to authenticated
  with check (sender_id = auth.uid() and receiver_id <> auth.uid() and status = 'pending'
    and exists (select 1 from public.raids r where r.id = raid_id and r.leader_id = auth.uid()));
drop policy if exists "raid_invites_update" on public.raid_invites;
create policy "raid_invites_update" on public.raid_invites for update to authenticated
  using (sender_id = auth.uid() or receiver_id = auth.uid())
  with check (sender_id = auth.uid() or receiver_id = auth.uid());
drop policy if exists "raid_invites_delete" on public.raid_invites;
create policy "raid_invites_delete" on public.raid_invites for delete to authenticated
  using (sender_id = auth.uid() or receiver_id = auth.uid());

-- Entrar na Raid: líder, Raid aberta, convite pendente ou pedido aprovado
drop policy if exists "join raid" on public.raid_members;
create policy "join raid" on public.raid_members for insert to authenticated
  with check (user_id = auth.uid() and (
    exists (select 1 from public.raids r where r.id = raid_id and (r.leader_id = auth.uid() or r.privacy = 'open'))
    or exists (select 1 from public.raid_invites i where i.raid_id = raid_members.raid_id and i.receiver_id = auth.uid() and i.status = 'pending')
    or exists (select 1 from public.raid_join_requests q where q.raid_id = raid_members.raid_id and q.user_id = auth.uid() and q.status = 'approved')
  ));
drop policy if exists "update own raid member" on public.raid_members;
create policy "update own raid member" on public.raid_members for update to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());
drop policy if exists "leader remove raid member" on public.raid_members;
create policy "leader remove raid member" on public.raid_members for delete to authenticated
  using (exists (select 1 from public.raids r where r.id = raid_id and r.leader_id = auth.uid()));
drop policy if exists "leader update raid" on public.raids;
create policy "leader update raid" on public.raids for update to authenticated
  using (leader_id = auth.uid())
  with check (exists (select 1 from public.raid_members m where m.raid_id = raids.id and m.user_id = raids.leader_id));

create or replace function public.approve_raid_request(p_request uuid)
returns void language plpgsql security definer set search_path = public, pg_temp as $$
declare q public.raid_join_requests;
begin
  select * into q from public.raid_join_requests where id = p_request;
  if q.id is null then raise exception 'REQUEST_NOT_FOUND'; end if;
  if not exists (select 1 from public.raids r where r.id = q.raid_id and r.leader_id = auth.uid()) then
    raise exception 'NOT_LEADER';
  end if;
  if exists (select 1 from public.raid_members m where m.user_id = q.user_id) then
    delete from public.raid_join_requests where id = q.id;
    raise exception 'ALREADY_IN_RAID';
  end if;
  insert into public.raid_members (raid_id, user_id, character_name, class_name, level, power, role, avatar, char_slot)
    values (q.raid_id, q.user_id, q.character_name, q.class_name, q.level, q.power, 'member', q.avatar, q.char_slot);
  delete from public.raid_join_requests where id = q.id;
end $$;
revoke all on function public.approve_raid_request(uuid) from public, anon;
grant execute on function public.approve_raid_request(uuid) to authenticated;
