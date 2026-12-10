alter table public.users
  add column if not exists suspended_until timestamptz,
  add column if not exists registration_review_required boolean not null default false;

alter table public.users
  drop constraint if exists users_account_status_check;

alter table public.users
  add constraint users_account_status_check
  check (account_status in ('active', 'pending_approval', 'suspended', 'deleted'));

alter table public.user_account_audit
  drop constraint if exists user_account_audit_action_check;

alter table public.user_account_audit
  add constraint user_account_audit_action_check
  check (action in ('suspend', 'reactivate', 'delete', 'approve'));

alter table public.user_account_audit
  add column if not exists suspension_duration text;

alter table public.user_account_audit
  drop constraint if exists user_account_audit_suspension_duration_check;

alter table public.user_account_audit
  add constraint user_account_audit_suspension_duration_check
  check (
    suspension_duration is null
    or suspension_duration in ('1h', '6h', '12h', '24h', '72h', '168h', '720h')
  );

drop index if exists public.users_registration_name_unique_idx;
create unique index users_registration_name_unique_idx
  on public.users (public.normalize_registration_name(full_name))
  where account_status <> 'deleted'
    and nullif(public.normalize_registration_name(full_name), '') is not null;

create or replace function public.validate_registration_identity()
returns trigger
language plpgsql
set search_path = pg_catalog, public
as $$
declare
  normalized_name text;
begin
  if new.account_status = 'deleted' then
    return new;
  end if;

  normalized_name := public.normalize_registration_name(new.full_name);

  if nullif(btrim(new.phone), '') is null then
    raise exception 'A phone number is required for every account.';
  end if;

  if nullif(normalized_name, '') is null
    or array_length(regexp_split_to_array(normalized_name, '[[:space:]]+'), 1) < 3
  then
    raise exception 'Registration requires a first name, middle name, and surname.';
  end if;

  if new.role::text = 'student'
    and nullif(upper(regexp_replace(coalesce(new.student_id_number, ''), '[^[:alnum:]]', '', 'g')), '') is null
  then
    raise exception 'A valid student registration number is required for student accounts.';
  end if;

  return new;
end;
$$;

create index if not exists user_account_audit_deleted_email_idx
  on public.user_account_audit (lower(target_email))
  where action = 'delete' and outcome in ('completed', 'pending') and target_email is not null;

create or replace function public.normalize_new_user_role()
returns trigger
language plpgsql
set search_path = public, pg_temp
as $$
begin
  if coalesce(new.role::text, '') not in ('student', 'tenant', 'caretaker', 'security') then
    new.role := 'student';
  end if;

  if new.role::text in ('caretaker', 'security') then
    new.account_status := 'pending_approval';
  end if;

  return new;
end;
$$;

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  requested_role text;
  deleted_account_match boolean;
begin
  requested_role := lower(coalesce(new.raw_user_meta_data->>'role', ''));
  if requested_role not in ('student', 'tenant', 'caretaker', 'security') then
    requested_role := 'student';
  end if;

  select exists (
    select 1
    from public.user_account_audit as audit
    where audit.action = 'delete'
      and audit.outcome in ('completed', 'pending')
      and (
        lower(btrim(audit.target_email)) = lower(btrim(new.email))
        or (
          audit.target_phone is not null
          and public.normalize_registration_phone(audit.target_phone) =
            public.normalize_registration_phone(new.raw_user_meta_data->>'phone')
        )
        or public.normalize_registration_name(audit.target_name) =
          public.normalize_registration_name(new.raw_user_meta_data->>'full_name')
      )
  ) into deleted_account_match;

  insert into public.users (
    id,
    full_name,
    phone,
    role,
    student_id_number,
    caretaker_type,
    tenant_type,
    account_status,
    registration_review_required
  )
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'full_name', 'New User'),
    new.raw_user_meta_data->>'phone',
    requested_role::public.user_role,
    new.raw_user_meta_data->>'student_id_number',
    case
      when requested_role = 'caretaker'
        and new.raw_user_meta_data->>'caretaker_type' in ('caretaker', 'landlord')
      then new.raw_user_meta_data->>'caretaker_type'
      else null
    end,
    case
      when requested_role = 'tenant'
        and new.raw_user_meta_data->>'tenant_type' in ('lecturer', 'other')
      then new.raw_user_meta_data->>'tenant_type'
      else null
    end,
    case
      when deleted_account_match or requested_role in ('caretaker', 'security') then 'pending_approval'
      else 'active'
    end,
    deleted_account_match
  );

  return new;
end;
$$;

create or replace function public.protect_user_account_status_updates()
returns trigger
language plpgsql
set search_path = public, pg_temp
as $$
begin
  if coalesce(auth.role(), '') <> 'service_role'
    and current_user <> 'postgres'
    and (
      new.account_status is distinct from old.account_status
      or new.suspended_until is distinct from old.suspended_until
      or new.registration_review_required is distinct from old.registration_review_required
    )
  then
    raise exception 'Account access status can only be changed by an administrator.';
  end if;

  return new;
end;
$$;

drop trigger if exists protect_user_account_status_updates on public.users;
create trigger protect_user_account_status_updates
  before update of account_status, suspended_until, registration_review_required
  on public.users
  for each row execute function public.protect_user_account_status_updates();

create or replace function public.restore_expired_account_suspension()
returns boolean
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  update public.users
  set account_status = 'active',
      suspended_until = null
  where id = auth.uid()
    and account_status = 'suspended'
    and suspended_until is not null
    and suspended_until <= now();

  return found;
end;
$$;

revoke all on function public.restore_expired_account_suspension() from public, anon;
grant execute on function public.restore_expired_account_suspension() to authenticated;
