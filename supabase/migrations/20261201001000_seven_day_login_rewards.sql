-- Requires the character save tables and 20261201000000_monthly_rewards_preview.sql.
create table public.rm_login_reward_days (
  account_id uuid not null references auth.users(id) on delete cascade,
  login_day date not null,
  primary key (account_id, login_day)
);
create table public.rm_login_reward_claims (
  account_id uuid not null references auth.users(id) on delete cascade,
  reward_day integer not null check (reward_day between 1 and 7),
  grant_id uuid not null unique references public.rm_monthly_grants(id) on delete cascade,
  primary key (account_id, reward_day)
);
alter table public.rm_login_reward_days enable row level security;
alter table public.rm_login_reward_claims enable row level security;
revoke all on public.rm_login_reward_days,public.rm_login_reward_claims from public,anon,authenticated;

create function public.rm_seven_day_login(p_slot integer default null, p_day integer default null)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := auth.uid();
  today date := (statement_timestamp() at time zone 'America/Sao_Paulo')::date;
  days_seen integer;
  grant_key uuid;
  reward_kind text;
  reward_amount integer;
begin
  if uid is null or (p_slot is not null and p_slot not between 1 and 3)
    or (p_day is not null and (p_day not between 1 and 7 or p_slot is null)) then
    raise exception 'Operação inválida';
  end if;
  if p_day is not null and (
    (p_slot=1 and not exists(select 1 from public.player_saves where user_id=uid)) or
    (p_slot<>1 and not exists(select 1 from public.player_character_slots where user_id=uid and slot=p_slot))
  ) then raise exception 'Selecione um personagem salvo'; end if;

  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(uid::text,716924));
  select count(*) into days_seen from public.rm_login_reward_days where account_id=uid;
  if days_seen < 7 then
    insert into public.rm_login_reward_days(account_id,login_day) values (uid,today)
      on conflict(account_id,login_day) do nothing;
    select count(*) into days_seen from public.rm_login_reward_days where account_id=uid;
  end if;

  if p_day is not null and not exists(
    select 1 from public.rm_login_reward_claims where account_id=uid and reward_day=p_day
  ) then
    if p_day > days_seen then raise exception 'Dia de login ainda indisponível'; end if;
    reward_kind := (array['gold','stones','essence','sand','gold','stones','essence'])[p_day];
    reward_amount := (array[1000,3,1,1,2000,5,3])[p_day];
    insert into public.rm_monthly_grants(account_id,slot,exchange_id,kind,amount)
      values (uid,p_slot,gen_random_uuid(),reward_kind,reward_amount) returning id into grant_key;
    insert into public.rm_login_reward_claims(account_id,reward_day,grant_id)
      values (uid,p_day,grant_key);
  end if;

  return jsonb_build_object(
    'days',days_seen,
    'claimed',(select coalesce(jsonb_agg(reward_day order by reward_day),'[]'::jsonb)
      from public.rm_login_reward_claims where account_id=uid),
    'grants',(select coalesce(jsonb_agg(jsonb_build_object('id',g.id,'kind',g.kind,'amount',g.amount)),'[]'::jsonb)
      from public.rm_login_reward_claims c join public.rm_monthly_grants g on g.id=c.grant_id
      where c.account_id=uid and g.account_id=uid and g.slot=p_slot and g.delivered_at is null)
  );
end;
$$;
revoke all on function public.rm_seven_day_login(integer,integer) from public,anon;
grant execute on function public.rm_seven_day_login(integer,integer) to authenticated;
