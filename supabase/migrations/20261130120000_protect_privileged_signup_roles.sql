create or replace function public.normalize_new_user_role()
returns trigger
language plpgsql
set search_path = public, pg_temp
as $$
begin
  if coalesce(new.role::text, '') not in ('student', 'caretaker') then
    new.role := 'student';
  end if;
  return new;
end;
$$;

drop trigger if exists normalize_privileged_signup_roles on public.users;
create trigger normalize_privileged_signup_roles
  before insert on public.users
  for each row execute function public.normalize_new_user_role();

create or replace function public.protect_user_role_updates()
returns trigger
language plpgsql
set search_path = public, pg_temp
as $$
begin
  if new.role is distinct from old.role
    and coalesce(auth.role(), '') <> 'service_role'
    and current_user <> 'postgres'
  then
    raise exception 'User roles can only be changed by an administrator.';
  end if;
  return new;
end;
$$;

drop trigger if exists protect_user_role_updates on public.users;
create trigger protect_user_role_updates
  before update of role on public.users
  for each row execute function public.protect_user_role_updates();
