alter table public.users
  add column if not exists caretaker_type text,
  add column if not exists tenant_type text;

alter table public.users
  drop constraint if exists users_caretaker_type_check;

alter table public.users
  add constraint users_caretaker_type_check
  check (
    caretaker_type is null
    or (role::text = 'caretaker' and caretaker_type in ('caretaker', 'landlord'))
  );

alter table public.users
  drop constraint if exists users_tenant_type_check;

alter table public.users
  add constraint users_tenant_type_check
  check (
    tenant_type is null
    or (role::text = 'tenant' and tenant_type in ('lecturer', 'other'))
  );
