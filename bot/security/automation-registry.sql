-- Draft only. Apply in preview after review; does not implement public visibility filtering.
begin;
create schema if not exists guardian_private;
revoke all on schema guardian_private from public, anon, authenticated;
create table if not exists guardian_private.automation_accounts (
 user_id uuid primary key references auth.users(id) on delete cascade,
 agent text not null check (agent in ('sentinel','tester')),
 enabled boolean not null default false,
 created_at timestamptz not null default now()
);
alter table guardian_private.automation_accounts enable row level security;
revoke all on guardian_private.automation_accounts from public, anon, authenticated;
commit;
-- Before enabling any account, enforce server-side exclusions in rankings,
-- search, presence, guilds, matchmaking, trades, mail and shared rewards.
-- Never use client-editable player JSON as the source of automation identity.
