-- Chat Mundial: retrato com moldura ao lado de cada mensagem.
-- Classe e aparência vêm do jogo (só visual, com validação de formato).
-- A moldura NÃO vem do cliente: é lida da moldura equipada (validada no servidor).
alter table public.world_chat
  add column if not exists class_name text,
  add column if not exists avatar jsonb,
  add column if not exists frame_id text,
  add column if not exists char_slot smallint;

create or replace function public.world_chat_fill_portrait()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  if new.class_name is not null and new.class_name not in ('Guerreiro','Mago','Arqueiro','Assassino') then
    new.class_name := null;
  end if;
  if new.avatar is not null and (jsonb_typeof(new.avatar) <> 'object' or octet_length(new.avatar::text) > 300) then
    new.avatar := null;
  end if;
  if new.frame_id = 'adm-exclusivo' and exists (select 1 from public.game_admins where user_id = auth.uid()) then
    return new;
  end if;
  new.frame_id := (
    select e.frame_id from public.portrait_frame_equipment e
    where e.user_id = auth.uid()
      and e.slot = coalesce(new.char_slot, 1)
      and coalesce(new.char_slot, 1) between 1 and 3
  );
  return new;
end
$$;

drop trigger if exists world_chat_portrait on public.world_chat;
create trigger world_chat_portrait
  before insert on public.world_chat
  for each row execute function public.world_chat_fill_portrait();
