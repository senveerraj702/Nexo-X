-- ============================================================================
-- NEXO X — Enquiry Management Schema & Strict Row Level Security (Supabase)
-- Run this SQL once in your Supabase project's SQL Editor.
-- ============================================================================

create extension if not exists pgcrypto;

create table if not exists public.enquiries (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(trim(name)) between 2 and 120),
  company text not null check (char_length(trim(company)) between 2 and 160),
  email text not null check (char_length(trim(email)) between 5 and 254),
  phone text not null check (char_length(trim(phone)) between 7 and 24),
  service text not null check (
    service in (
      'Website Design & Development',
      '3D Website Experience',
      'E-commerce Development',
      'Digital Marketing',
      'SEO & Branding',
      'AI Solutions',
      'Custom Software',
      'Other'
    )
  ),
  budget text,
  timeline text not null check (char_length(trim(timeline)) between 2 and 120),
  description text not null check (char_length(trim(description)) between 12 and 4000),
  status text not null default 'New' check (
    status in ('New', 'Contacted', 'In Progress', 'Completed')
  ),
  notification_sent boolean not null default false,
  notification_error text,
  idempotency_key text unique,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Keep updated_at current on every update
create or replace function public.set_enquiries_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_enquiries_updated_at on public.enquiries;
create trigger trg_enquiries_updated_at
  before update on public.enquiries
  for each row execute function public.set_enquiries_updated_at();

-- Indexes for fast admin filtering, sorting, and duplicate checks
create index if not exists idx_enquiries_created_at on public.enquiries (created_at desc);
create index if not exists idx_enquiries_status on public.enquiries (status);
create index if not exists idx_enquiries_email_lower on public.enquiries (lower(email));

-- Strict Row Level Security:
-- NO direct access for anon or authenticated browser clients.
-- All reads, inserts, updates, and deletes must go through the server-side API
-- holding SUPABASE_SERVICE_ROLE_KEY in environment variables (never in frontend).
alter table public.enquiries enable row level security;

revoke all on table public.enquiries from anon, authenticated;

