-- ============================================================================
-- Supabase PostgreSQL Schema for School Management System (SMS)
-- Run this SQL in your Supabase Dashboard -> SQL Editor
-- ============================================================================

create table if not exists public.sms_app_data (
  key text primary key,
  data jsonb not null,
  updated_at timestamptz not null default now()
);

-- Automatically keep updated_at current
create or replace function public.set_sms_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_sms_app_data_updated_at on public.sms_app_data;
create trigger trg_sms_app_data_updated_at
before update on public.sms_app_data
for each row
execute function public.set_sms_updated_at();

-- Enable Row Level Security (RLS)
alter table public.sms_app_data enable row level security;

-- Allow read/write access via the project's anon key.
-- Note: Once you enable Supabase Auth login for teachers/principals,
-- replace `true` with `auth.role() = 'authenticated'`.
drop policy if exists "Allow SMS app read/write" on public.sms_app_data;
create policy "Allow SMS app read/write"
on public.sms_app_data
for all
using (true)
with check (true);
