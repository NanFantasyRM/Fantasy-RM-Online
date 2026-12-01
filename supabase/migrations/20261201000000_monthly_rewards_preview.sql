-- Apply to the test database only. No existing inventory or save is rewritten.
create table public.rm_monthly_grants (
  id uuid primary key default gen_random_uuid(),
  account_id uuid not null references auth.users(id) on delete cascade,
  slot integer not null check (slot between 1 and 3),
  delivered_at timestamptz,
  claim_day date,
  exchange_id uuid,
  kind text not null check (kind in ('gold','stones','essence','sand','fragments','egg')),
  amount integer not null check (amount > 0),
  check ((claim_day is null) <> (exchange_id is null)),
  unique(account_id,claim_day),
  unique(account_id,exchange_id)
);
alter table public.rm_monthly_grants enable row level security;
revoke all on public.rm_monthly_grants from anon, authenticated, public;

create function public.rm_monthly_calendar(p_slot integer, p_action text default 'status', p_exchange uuid default null)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := auth.uid();
  today date := (statement_timestamp() at time zone 'America/Sao_Paulo')::date;
  origin constant date := date '2026-12-01';
  cycle_start date := today - (((today-origin)%30+30)%30);
  day_index integer := today-cycle_start+1;
  balance integer;
  fragment_award integer;
  reward_kind text;
  reward_amount integer;
begin
  if uid is null or p_slot is null or p_slot not between 1 and 3
     or p_action is null or p_action not in ('status','claim','exchange') then
    raise exception 'Operação inválida';
  end if;
  if (p_slot=1 and not exists(select 1 from public.player_saves where user_id=uid))
     or (p_slot<>1 and not exists(select 1 from public.player_character_slots where user_id=uid and slot=p_slot)) then
    raise exception 'Selecione um personagem salvo';
  end if;
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(uid::text,716924));
  select coalesce(sum(case kind when 'fragments' then amount when 'egg' then -80 else 0 end),0)
    into balance from public.rm_monthly_grants where account_id=uid;
  if p_action='claim' then
    fragment_award := case day_index when 7 then 10 when 14 then 15 when 21 then 20 when 28 then 25 when 30 then 10 else 0 end;
    reward_kind := case when fragment_award>0 then 'fragments' else
      (array['gold','stones','essence','sand'])[(day_index-1)%4+1] end;
    reward_amount := case reward_kind when 'fragments' then fragment_award when 'gold' then 1000 when 'stones' then 3 else 1 end;
    insert into public.rm_monthly_grants(account_id,slot,claim_day,kind,amount)
      values(uid,p_slot,today,reward_kind,reward_amount)
      on conflict(account_id,claim_day) do nothing;
  elsif p_action='exchange' then
    if p_exchange is null then raise exception 'Identificador de troca ausente'; end if;
    if not exists(select 1 from public.rm_monthly_grants where account_id=uid and exchange_id=p_exchange) then
      if balance<80 then raise exception 'São necessários 80 fragmentos'; end if;
      insert into public.rm_monthly_grants(account_id,slot,exchange_id,kind,amount)
        values(uid,p_slot,p_exchange,'egg',1);
    end if;
  end if;
  return jsonb_build_object(
   'day',day_index,'cycleEnd',cycle_start+30,
   'fragments',(select coalesce(sum(case kind when 'fragments' then amount when 'egg' then -80 else 0 end),0) from public.rm_monthly_grants where account_id=uid),
   'claimed',(select coalesce(jsonb_agg(claim_day-cycle_start+1 order by claim_day),'[]'::jsonb) from public.rm_monthly_grants where account_id=uid and claim_day between cycle_start and today),
   'grants',(select coalesce(jsonb_agg(jsonb_build_object('id',id,'kind',kind,'amount',amount)),'[]'::jsonb)
     from public.rm_monthly_grants where account_id=uid and slot=p_slot and kind<>'fragments' and delivered_at is null));
end;
$$;
revoke all on function public.rm_monthly_calendar(integer,text,uuid) from public, anon;
grant execute on function public.rm_monthly_calendar(integer,text,uuid) to authenticated;

-- An older tab cannot overwrite a save that has already received a calendar grant.
create function public.rm_keep_monthly_grants()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if not (coalesce(new.player->'monthlyGrantIds','[]'::jsonb) @>
          coalesce(old.player->'monthlyGrantIds','[]'::jsonb)) then
    raise exception 'Salvamento desatualizado; recarregue o personagem';
  end if;
  if new.player->'monthlyGrantIds' is distinct from old.player->'monthlyGrantIds' then
    update public.rm_monthly_grants set delivered_at=statement_timestamp()
    where account_id=new.user_id and delivered_at is null
      and slot=case when tg_table_name='player_saves' then 1 else (to_jsonb(new)->>'slot')::integer end
      and (new.player->'monthlyGrantIds') ? id::text;
  end if;
  return new;
end;
$$;
revoke all on function public.rm_keep_monthly_grants() from public, anon, authenticated;
create trigger rm_keep_monthly_grants before update on public.player_saves
for each row execute function public.rm_keep_monthly_grants();
create trigger rm_keep_monthly_grants before update on public.player_character_slots
for each row execute function public.rm_keep_monthly_grants();

create function public.rm_weekend_clock()
returns bigint language sql stable security invoker set search_path = '' as $$
  select (extract(epoch from statement_timestamp())*1000)::bigint;
$$;
revoke all on function public.rm_weekend_clock() from public, anon;
grant execute on function public.rm_weekend_clock() to authenticated;
