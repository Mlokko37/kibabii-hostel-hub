create table if not exists public.hostel_inspections (
  id uuid primary key default gen_random_uuid(),
  hostel_id uuid not null references public.hostels(id) on delete cascade,
  inspector_id uuid references public.users(id) on delete set null,
  water_supply text not null check (water_supply in ('good', 'attention', 'urgent')),
  sanitation text not null check (sanitation in ('good', 'attention', 'urgent')),
  electrical_safety text not null check (electrical_safety in ('good', 'attention', 'urgent')),
  fire_safety text not null check (fire_safety in ('good', 'attention', 'urgent')),
  locks_security text not null check (locks_security in ('good', 'attention', 'urgent')),
  waste_management text not null check (waste_management in ('good', 'attention', 'urgent')),
  condition_status text generated always as (
    case
      when 'urgent' in (water_supply, sanitation, electrical_safety, fire_safety, locks_security, waste_management)
        then 'urgent'
      when 'attention' in (water_supply, sanitation, electrical_safety, fire_safety, locks_security, waste_management)
        then 'attention'
      else 'healthy'
    end
  ) stored,
  inspected_at timestamptz not null default now()
);

create index if not exists hostel_inspections_hostel_inspected_idx
  on public.hostel_inspections (hostel_id, inspected_at desc);
create index if not exists hostel_inspections_status_inspected_idx
  on public.hostel_inspections (condition_status, inspected_at desc);

alter table public.hostel_inspections enable row level security;
revoke all on table public.hostel_inspections from public, anon, authenticated;
grant all on table public.hostel_inspections to service_role;
