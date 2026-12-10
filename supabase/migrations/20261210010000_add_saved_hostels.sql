create table if not exists public.saved_hostels (
  user_id uuid not null references public.users(id) on delete cascade,
  hostel_id uuid not null references public.hostels(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, hostel_id)
);

create index if not exists saved_hostels_user_created_idx
  on public.saved_hostels (user_id, created_at desc);

create index if not exists saved_hostels_hostel_id_idx
  on public.saved_hostels (hostel_id);

alter table public.saved_hostels enable row level security;
revoke all on public.saved_hostels from anon, authenticated;
grant select, insert, delete on public.saved_hostels to authenticated;

drop policy if exists "Users read their saved hostels" on public.saved_hostels;
create policy "Users read their saved hostels"
  on public.saved_hostels
  for select
  to authenticated
  using (user_id = (select auth.uid()));

drop policy if exists "Users save their own hostels" on public.saved_hostels;
create policy "Users save their own hostels"
  on public.saved_hostels
  for insert
  to authenticated
  with check (
    user_id = (select auth.uid())
    and exists (
      select 1
      from public.users
      where users.id = auth.uid()
        and users.account_status::text = 'active'
    )
    and exists (
      select 1
      from public.hostels
      where hostels.id = hostel_id
        and hostels.status::text = 'approved'
    )
  );

drop policy if exists "Users remove their saved hostels" on public.saved_hostels;
create policy "Users remove their saved hostels"
  on public.saved_hostels
  for delete
  to authenticated
  using (user_id = (select auth.uid()));
