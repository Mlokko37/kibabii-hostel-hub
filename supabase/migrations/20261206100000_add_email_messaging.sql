create table if not exists public.incoming_email_messages (
  id uuid primary key default gen_random_uuid(),
  external_id text not null unique,
  from_address text not null,
  from_name text,
  to_address text not null,
  subject text not null default '(no subject)',
  body_text text not null default '',
  received_at timestamptz not null,
  imported_at timestamptz not null default now()
);

create index if not exists incoming_email_messages_received_at_idx
  on public.incoming_email_messages (received_at desc);

alter table public.incoming_email_messages enable row level security;
revoke all on public.incoming_email_messages from anon, authenticated;
grant select on public.incoming_email_messages to authenticated;
grant all on public.incoming_email_messages to service_role;

drop policy if exists "Active administrators read incoming email" on public.incoming_email_messages;
create policy "Active administrators read incoming email"
  on public.incoming_email_messages
  for select
  to authenticated
  using (
    exists (
      select 1
      from public.users
      where users.id = auth.uid()
        and users.role::text = 'admin'
        and users.account_status::text = 'active'
    )
  );

create table if not exists public.email_sync_state (
  folder text primary key,
  uid_validity text not null,
  last_uid integer not null default 0,
  updated_at timestamptz not null default now()
);

alter table public.email_sync_state enable row level security;
revoke all on public.email_sync_state from anon, authenticated;
grant all on public.email_sync_state to service_role;

create table if not exists public.hostel_inquiry_rate_limits (
  id bigint generated always as identity primary key,
  fingerprint_hash text not null,
  created_at timestamptz not null default now()
);

create index if not exists hostel_inquiry_rate_limits_fingerprint_created_idx
  on public.hostel_inquiry_rate_limits (fingerprint_hash, created_at desc);

alter table public.hostel_inquiry_rate_limits enable row level security;
revoke all on public.hostel_inquiry_rate_limits from anon, authenticated;
grant all on public.hostel_inquiry_rate_limits to service_role;
grant usage, select on sequence public.hostel_inquiry_rate_limits_id_seq to service_role;

create table if not exists public.email_announcement_logs (
  id uuid primary key default gen_random_uuid(),
  sender_id uuid not null references public.users(id),
  subject text not null,
  recipient_count integer not null default 0,
  status text not null check (status in ('sending', 'sent', 'failed')),
  failure_message text,
  created_at timestamptz not null default now()
);

create index if not exists email_announcement_logs_created_at_idx
  on public.email_announcement_logs (created_at desc);

alter table public.email_announcement_logs enable row level security;
revoke all on public.email_announcement_logs from anon, authenticated;
grant select on public.email_announcement_logs to authenticated;
grant all on public.email_announcement_logs to service_role;

drop policy if exists "Active administrators read email announcement logs" on public.email_announcement_logs;
create policy "Active administrators read email announcement logs"
  on public.email_announcement_logs
  for select
  to authenticated
  using (
    exists (
      select 1
      from public.users
      where users.id = auth.uid()
        and users.role::text = 'admin'
        and users.account_status::text = 'active'
    )
  );
