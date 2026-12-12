create table if not exists public.user_flags (
  id uuid primary key default gen_random_uuid(),
  target_user_id uuid not null references public.users(id) on delete cascade,
  flagged_by uuid references public.users(id) on delete set null,
  category text not null check (category in ('identity_concern', 'conduct_concern', 'safety_concern', 'other')),
  reason text not null check (char_length(btrim(reason)) between 10 and 1000),
  status text not null default 'open' check (status in ('open', 'resolved')),
  created_at timestamptz not null default now(),
  resolved_by uuid references public.users(id) on delete set null,
  resolved_at timestamptz,
  resolution text check (resolution is null or char_length(btrim(resolution)) between 10 and 1000)
);

create index if not exists user_flags_status_created_idx
  on public.user_flags (status, created_at desc);
create index if not exists user_flags_target_created_idx
  on public.user_flags (target_user_id, created_at desc);

alter table public.user_flags enable row level security;
revoke all on table public.user_flags from public, anon, authenticated;
grant all on table public.user_flags to service_role;

create table if not exists public.admin_notifications (
  id uuid primary key default gen_random_uuid(),
  recipient_user_id uuid references public.users(id) on delete cascade,
  created_by uuid references public.users(id) on delete set null,
  category text not null check (category in ('instruction', 'account_update', 'safety_notice', 'other')),
  title text not null check (char_length(btrim(title)) between 1 and 120),
  message text not null check (char_length(btrim(message)) between 1 and 3000),
  created_at timestamptz not null default now()
);

create index if not exists admin_notifications_recipient_created_idx
  on public.admin_notifications (recipient_user_id, created_at desc);
create index if not exists admin_notifications_created_idx
  on public.admin_notifications (created_at desc);

alter table public.admin_notifications enable row level security;
revoke all on table public.admin_notifications from public, anon, authenticated;
grant all on table public.admin_notifications to service_role;
