alter table public.users
  add column if not exists account_status text not null default 'active';

alter table public.users
  drop constraint if exists users_account_status_check;

alter table public.users
  add constraint users_account_status_check
  check (account_status in ('active', 'suspended', 'deleted'));

create table if not exists public.user_account_audit (
  id uuid primary key default gen_random_uuid(),
  target_user_id uuid not null,
  target_email text,
  target_name text not null,
  target_phone text,
  target_role text not null,
  actor_user_id uuid not null,
  action text not null check (action in ('suspend', 'reactivate', 'delete')),
  outcome text not null default 'pending' check (outcome in ('pending', 'completed', 'failed')),
  reason text not null,
  failure_message text,
  created_at timestamptz not null default now(),
  completed_at timestamptz
);

create index if not exists user_account_audit_target_created_idx
  on public.user_account_audit (target_user_id, created_at desc);

alter table public.user_account_audit enable row level security;
revoke all on public.user_account_audit from anon, authenticated;
grant all on public.user_account_audit to service_role;
