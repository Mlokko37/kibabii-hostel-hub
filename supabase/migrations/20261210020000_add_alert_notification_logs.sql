create table if not exists public.alert_notification_logs (
  id uuid primary key default gen_random_uuid(),
  alert_id uuid references public.alerts(id) on delete set null,
  sender_id uuid not null references public.users(id),
  recipient_count integer not null default 0,
  status text not null check (status in ('sending', 'sent', 'failed')),
  failure_message text,
  created_at timestamptz not null default now()
);

create index if not exists alert_notification_logs_created_at_idx
  on public.alert_notification_logs (created_at desc);

alter table public.alert_notification_logs enable row level security;
revoke all on public.alert_notification_logs from anon, authenticated;
grant select on public.alert_notification_logs to authenticated;
grant all on public.alert_notification_logs to service_role;

drop policy if exists "Active administrators read alert notification logs" on public.alert_notification_logs;
create policy "Active administrators read alert notification logs"
  on public.alert_notification_logs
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
