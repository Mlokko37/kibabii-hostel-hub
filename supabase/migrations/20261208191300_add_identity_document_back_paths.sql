alter table public.users
  add column if not exists student_id_card_back_path text,
  add column if not exists national_id_back_path text;
