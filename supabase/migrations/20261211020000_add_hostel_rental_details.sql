alter table public.hostels
  add column if not exists service_details jsonb not null default '{}'::jsonb,
  add column if not exists payment_details jsonb not null
    default '{"cash_accepted": true, "methods": [], "method_details": {}}'::jsonb,
  add column if not exists room_rules text,
  add column if not exists short_holiday_security_fee numeric(10, 2),
  add column if not exists long_holiday_security_fee numeric(10, 2);

alter table public.hostels
  drop constraint if exists hostels_short_holiday_security_fee_check,
  add constraint hostels_short_holiday_security_fee_check
    check (short_holiday_security_fee is null or short_holiday_security_fee >= 0),
  drop constraint if exists hostels_long_holiday_security_fee_check,
  add constraint hostels_long_holiday_security_fee_check
    check (long_holiday_security_fee is null or long_holiday_security_fee >= 0);
