create table if not exists public.system_events (
  id uuid primary key default gen_random_uuid(),
  event_type text not null check (event_type in ('page_load', 'search', 'server_error', 'client_error', 'heartbeat')),
  route text not null,
  area text,
  event_label text,
  duration_ms integer,
  status_code smallint,
  dedupe_key text unique,
  created_at timestamptz not null default now()
);

alter table public.system_events
  drop constraint if exists system_events_event_type_check;
alter table public.system_events
  add constraint system_events_event_type_check
  check (event_type in ('page_load', 'search', 'server_error', 'client_error', 'heartbeat'));

create index if not exists system_events_created_at_idx
  on public.system_events (created_at desc);
create index if not exists system_events_type_created_idx
  on public.system_events (event_type, created_at desc);
create index if not exists system_events_area_created_idx
  on public.system_events (area, created_at desc)
  where event_type = 'search';

alter table public.system_events enable row level security;
revoke all on public.system_events from anon, authenticated;
grant all on public.system_events to service_role;

create table if not exists public.system_settings (
  id smallint primary key default 1 check (id = 1),
  maintenance_mode boolean not null default false,
  registration_enabled boolean not null default true,
  log_retention_days smallint not null default 30 check (log_retention_days between 1 and 365),
  error_threshold_per_100_loads numeric(5, 2) not null default 5 check (error_threshold_per_100_loads between 0 and 100),
  monitor_interval_minutes smallint not null default 5 check (monitor_interval_minutes between 1 and 60),
  monitor_token_hash text,
  updated_at timestamptz not null default now(),
  updated_by uuid
);

insert into public.system_settings (id)
values (1)
on conflict (id) do nothing;

alter table public.system_settings enable row level security;
revoke all on public.system_settings from anon, authenticated;
grant all on public.system_settings to service_role;

create or replace view public.system_public_config as
select maintenance_mode, registration_enabled
from public.system_settings
where id = 1;

revoke all on public.system_public_config from public;
grant select on public.system_public_config to anon, authenticated;
