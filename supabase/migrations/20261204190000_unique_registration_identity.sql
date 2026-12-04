create or replace function public.normalize_registration_name(value text)
returns text
language sql
immutable
strict
parallel safe
set search_path = pg_catalog
as $$
  select btrim(
    regexp_replace(
      regexp_replace(lower(value), '[[:punct:]]+', ' ', 'g'),
      '[[:space:]]+',
      ' ',
      'g'
    )
  );
$$;

create or replace function public.normalize_registration_phone(value text)
returns text
language sql
immutable
strict
parallel safe
set search_path = pg_catalog
as $$
  with phone_digits as (
    select regexp_replace(value, '[^0-9]', '', 'g') as digits
  )
  select case
    when char_length(digits) = 10 and left(digits, 1) = '0'
      then '254' || right(digits, 9)
    when char_length(digits) = 9
      then '254' || digits
    else digits
  end
  from phone_digits;
$$;

do $$
begin
  if exists (
    select 1
    from public.users
    where nullif(public.normalize_registration_name(full_name), '') is not null
    group by public.normalize_registration_name(full_name)
    having count(*) > 1
  ) then
    raise exception 'Existing users have duplicate normalized full names. Update those profiles before applying this migration.';
  end if;

  if exists (
    select 1
    from public.users
    where nullif(public.normalize_registration_phone(phone), '') is not null
    group by public.normalize_registration_phone(phone)
    having count(*) > 1
  ) then
    raise exception 'Existing users have duplicate phone numbers. Resolve those profiles before applying this migration.';
  end if;

  if exists (
    select 1
    from public.users
    where role::text = 'student'
      and nullif(btrim(student_id_number), '') is not null
    group by upper(regexp_replace(student_id_number, '[^[:alnum:]]', '', 'g'))
    having count(*) > 1
  ) then
    raise exception 'Existing students have duplicate registration numbers. Resolve those profiles before applying this migration.';
  end if;
end;
$$;

create unique index if not exists users_registration_name_unique_idx
  on public.users (public.normalize_registration_name(full_name))
  where nullif(public.normalize_registration_name(full_name), '') is not null;

create unique index if not exists users_registration_phone_unique_idx
  on public.users (public.normalize_registration_phone(phone))
  where nullif(public.normalize_registration_phone(phone), '') is not null;

create unique index if not exists users_registration_student_id_unique_idx
  on public.users (upper(regexp_replace(student_id_number, '[^[:alnum:]]', '', 'g')))
  where role = 'student'
    and nullif(btrim(student_id_number), '') is not null;

create or replace function public.validate_registration_identity()
returns trigger
language plpgsql
set search_path = pg_catalog, public
as $$
declare
  normalized_name text;
begin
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

drop trigger if exists validate_registration_identity on public.users;
create trigger validate_registration_identity
  before insert or update of full_name, phone, student_id_number, role
  on public.users
  for each row execute function public.validate_registration_identity();
