alter table public.hostels
  add column if not exists latitude double precision,
  add column if not exists longitude double precision;

alter table public.reports
  add column if not exists photo_url text;
