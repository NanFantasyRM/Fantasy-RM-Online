-- Review and apply only to the test project.
begin;
create table if not exists public.bot_resource_history (
 id bigint generated always as identity primary key,
 character_id text not null,
 source_updated_at timestamptz not null,
 observed_at timestamptz not null default now(),
 resources jsonb not null check (jsonb_typeof(resources) = 'object'),
 unique(character_id, source_updated_at)
);
alter table public.bot_resource_history enable row level security;
revoke all on public.bot_resource_history from public, anon, authenticated;
grant select, insert on public.bot_resource_history to service_role;
grant usage on sequence public.bot_resource_history_id_seq to service_role;
create index if not exists bot_resource_history_character_time_idx on public.bot_resource_history(character_id, source_updated_at desc);
commit;
