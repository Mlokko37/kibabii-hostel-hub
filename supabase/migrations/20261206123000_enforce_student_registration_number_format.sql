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
    and coalesce(new.student_id_number, '') !~ '^[A-Z]{1,5}/[0-9]{1,9}/[0-9]{1,4}$'
  then
    raise exception 'Student registration number must match the format BIT/0045/21.';
  end if;

  return new;
end;
$$;
