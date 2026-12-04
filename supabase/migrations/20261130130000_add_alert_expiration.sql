alter table public.alerts
  add column if not exists expires_at timestamptz;

update public.alerts
set expires_at = coalesce(
  expires_at,
  published_at + interval '7 days',
  now() + interval '7 days'
)
where expires_at is null;

alter table public.alerts
  alter column expires_at set default (now() + interval '7 days'),
  alter column expires_at set not null;
