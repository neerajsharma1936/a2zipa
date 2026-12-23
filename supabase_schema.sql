-- A2Z Complete Supabase Schema & RLS Policies
-- Run this entire script once in Supabase SQL Editor -> New Query.

create table if not exists public.profiles (
  id uuid references auth.users on delete cascade primary key,
  email text not null,
  full_name text,
  role text not null default 'user' check (role in ('user', 'admin', 'super_admin')),
  status text not null default 'Active' check (status in ('Active', 'Inactive')),
  permissions jsonb default '["ALL_PERMISSIONS"]'::jsonb,
  created_at timestamptz default now()
);

create table if not exists public.admissions (
  id uuid default gen_random_uuid() primary key,
  full_name text not null,
  father_name text,
  aadhar_name text,
  phone text not null,
  email text,
  course text not null,
  status text not null default 'New Request' check (status in ('New Request', 'Converted', 'Completed')),
  certificate_approved boolean default false,
  certificate_id text unique,
  created_at timestamptz default now()
);

create table if not exists public.internships (
  id uuid default gen_random_uuid() primary key,
  full_name text not null,
  phone text not null,
  email text,
  qualification text not null,
  branch text,
  college text,
  roll_no text,
  registration_no text,
  start_date date,
  end_date date,
  status text not null default 'New Request' check (status in ('New Request', 'Converted', 'Completed')),
  certificate_approved boolean default false,
  certificate_id text unique,
  created_at timestamptz default now()
);

create table if not exists public.placements (
  id uuid default gen_random_uuid() primary key,
  full_name text not null,
  phone text not null,
  email text,
  company text,
  role text,
  resume_url text,
  internship_certificate_url text,
  status text not null default 'New Request' check (status in ('New Request', 'Placed')),
  created_at timestamptz default now()
);

create table if not exists public.connect_requests (
  id uuid default gen_random_uuid() primary key,
  name text not null,
  phone text not null,
  status text not null default 'New',
  created_at timestamptz default now()
);

create table if not exists public.app_settings (
  key text primary key,
  value jsonb not null,
  updated_at timestamptz default now()
);

-- Storage bucket for Placement Resumes & Certificates
insert into storage.buckets (id, name, public)
values ('documents', 'documents', true)
on conflict (id) do nothing;

-- Enable RLS
alter table public.profiles enable row level security;
alter table public.admissions enable row level security;
alter table public.internships enable row level security;
alter table public.placements enable row level security;
alter table public.connect_requests enable row level security;
alter table public.app_settings enable row level security;

-- Drop existing policies safely so this script can be re-run idempotently
drop policy if exists "Public upload documents" on storage.objects;
drop policy if exists "Public read documents" on storage.objects;
drop policy if exists "Users read own profile" on public.profiles;
drop policy if exists "Authenticated manage profiles" on public.profiles;
drop policy if exists "Public insert admissions" on public.admissions;
drop policy if exists "Public read admissions" on public.admissions;
drop policy if exists "Authenticated manage admissions" on public.admissions;
drop policy if exists "Public insert internships" on public.internships;
drop policy if exists "Public read internships" on public.internships;
drop policy if exists "Authenticated manage internships" on public.internships;
drop policy if exists "Public insert placements" on public.placements;
drop policy if exists "Authenticated manage placements" on public.placements;
drop policy if exists "Public insert connect_requests" on public.connect_requests;
drop policy if exists "Authenticated manage connect_requests" on public.connect_requests;
drop policy if exists "Public read app_settings" on public.app_settings;
drop policy if exists "Authenticated manage app_settings" on public.app_settings;

-- Storage policies
create policy "Public upload documents" on storage.objects
  for insert to anon, authenticated
  with check (bucket_id = 'documents');

create policy "Public read documents" on storage.objects
  for select to anon, authenticated
  using (bucket_id = 'documents');

-- Profiles policies (no recursion)
create policy "Users read own profile" on public.profiles
  for select to authenticated
  using (auth.uid() = id);

create policy "Authenticated manage profiles" on public.profiles
  for all to authenticated
  using (true)
  with check (true);

-- Admissions policies
create policy "Public insert admissions" on public.admissions
  for insert to anon, authenticated
  with check (true);

create policy "Public read admissions" on public.admissions
  for select to anon, authenticated
  using (true);

create policy "Authenticated manage admissions" on public.admissions
  for all to authenticated
  using (true)
  with check (true);

-- Internships policies
create policy "Public insert internships" on public.internships
  for insert to anon, authenticated
  with check (true);

create policy "Public read internships" on public.internships
  for select to anon, authenticated
  using (true);

create policy "Authenticated manage internships" on public.internships
  for all to authenticated
  using (true)
  with check (true);

-- Placements policies
create policy "Public insert placements" on public.placements
  for insert to anon, authenticated
  with check (true);

create policy "Authenticated manage placements" on public.placements
  for all to authenticated
  using (true)
  with check (true);

-- Connect Requests policies
create policy "Public insert connect_requests" on public.connect_requests
  for insert to anon, authenticated
  with check (true);

create policy "Authenticated manage connect_requests" on public.connect_requests
  for all to authenticated
  using (true)
  with check (true);

-- App Settings policies (public read for dropdowns/CMS, authenticated write)
create policy "Public read app_settings" on public.app_settings
  for select to anon, authenticated
  using (true);

create policy "Authenticated manage app_settings" on public.app_settings
  for all to authenticated
  using (true)
  with check (true);
