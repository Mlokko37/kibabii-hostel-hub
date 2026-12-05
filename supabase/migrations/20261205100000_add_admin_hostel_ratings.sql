alter table public.hostels
  add column if not exists admin_safety_rating smallint
    check (admin_safety_rating between 1 and 5),
  add column if not exists admin_facilities_rating smallint
    check (admin_facilities_rating between 1 and 5),
  add column if not exists admin_condition_rating smallint
    check (admin_condition_rating between 1 and 5),
  add column if not exists admin_value_rating smallint
    check (admin_value_rating between 1 and 5),
  add column if not exists admin_freshness_rating smallint
    check (admin_freshness_rating between 1 and 5),
  add column if not exists admin_rating numeric(3, 2)
    generated always as (
      case
        when admin_safety_rating is not null
          and admin_facilities_rating is not null
          and admin_condition_rating is not null
          and admin_value_rating is not null
          and admin_freshness_rating is not null
        then round((
          admin_safety_rating::numeric
          + admin_facilities_rating
          + admin_condition_rating
          + admin_value_rating
          + admin_freshness_rating
        ) / 5, 2)
      end
    ) stored;
