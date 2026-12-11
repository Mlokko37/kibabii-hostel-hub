create table if not exists public.hostel_tenants (
  id uuid primary key default gen_random_uuid(),
  hostel_id uuid not null references public.hostels(id) on delete cascade,
  tenant_id uuid not null references public.users(id) on delete cascade,
  assigned_by uuid references public.users(id) on delete set null,
  assigned_at timestamptz not null default now(),
  unique (hostel_id, tenant_id)
);

create index if not exists hostel_tenants_tenant_assigned_idx
  on public.hostel_tenants (tenant_id, assigned_at desc);
create index if not exists hostel_tenants_hostel_assigned_idx
  on public.hostel_tenants (hostel_id, assigned_at desc);

alter table public.hostel_tenants enable row level security;
revoke all on table public.hostel_tenants from public, anon, authenticated;
grant all on table public.hostel_tenants to service_role;
