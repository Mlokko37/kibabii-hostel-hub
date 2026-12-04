alter table public.users
  add column if not exists profile_image_path text,
  add column if not exists student_id_number text,
  add column if not exists gender text,
  add column if not exists course text,
  add column if not exists age smallint,
  add column if not exists student_id_card_path text,
  add column if not exists national_id_path text;

alter table public.users
  drop constraint if exists users_age_check;

alter table public.users
  add constraint users_age_check
  check (age is null or age between 1 and 120);

alter table public.hostels
  add column if not exists tenant_types text[] not null default array['student']::text[];

alter table public.hostels
  drop constraint if exists hostels_tenant_types_check;

alter table public.hostels
  add constraint hostels_tenant_types_check
  check (
    cardinality(tenant_types) > 0
    and tenant_types <@ array['student', 'lecturer', 'other']::text[]
  );

create or replace function public.normalize_new_user_role()
returns trigger
language plpgsql
set search_path = public, pg_temp
as $$
begin
  if coalesce(new.role::text, '') not in ('student', 'tenant', 'caretaker') then
    new.role := 'student';
  end if;
  return new;
end;
$$;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'user-verification-documents',
  'user-verification-documents',
  false,
  10485760,
  array['image/jpeg', 'image/png', 'image/webp', 'application/pdf']
)
on conflict (id) do update
set public = false,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "Users upload their own verification documents" on storage.objects;
create policy "Users upload their own verification documents"
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'user-verification-documents'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

drop policy if exists "Users view their own verification documents" on storage.objects;
create policy "Users view their own verification documents"
  on storage.objects for select to authenticated
  using (
    bucket_id = 'user-verification-documents'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

drop policy if exists "Users delete their own verification documents" on storage.objects;
create policy "Users delete their own verification documents"
  on storage.objects for delete to authenticated
  using (
    bucket_id = 'user-verification-documents'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

drop policy if exists "Verification documents restrict reads to their owner" on storage.objects;
create policy "Verification documents restrict reads to their owner"
  on storage.objects as restrictive for select to public
  using (
    bucket_id <> 'user-verification-documents'
    or (storage.foldername(name))[1] = (select auth.uid())::text
  );

drop policy if exists "Verification documents restrict uploads to their owner" on storage.objects;
create policy "Verification documents restrict uploads to their owner"
  on storage.objects as restrictive for insert to public
  with check (
    bucket_id <> 'user-verification-documents'
    or (storage.foldername(name))[1] = (select auth.uid())::text
  );

drop policy if exists "Verification documents restrict updates to their owner" on storage.objects;
create policy "Verification documents restrict updates to their owner"
  on storage.objects as restrictive for update to public
  using (
    bucket_id <> 'user-verification-documents'
    or (storage.foldername(name))[1] = (select auth.uid())::text
  )
  with check (
    bucket_id <> 'user-verification-documents'
    or (storage.foldername(name))[1] = (select auth.uid())::text
  );

drop policy if exists "Verification documents restrict deletes to their owner" on storage.objects;
create policy "Verification documents restrict deletes to their owner"
  on storage.objects as restrictive for delete to public
  using (
    bucket_id <> 'user-verification-documents'
    or (storage.foldername(name))[1] = (select auth.uid())::text
  );
