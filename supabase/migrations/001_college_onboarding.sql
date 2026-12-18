-- CampusCrave College-Based Onboarding, Discovery & Delivery Address Schema
-- Includes Row Level Security (RLS) so users can only access their own private data.

create table if not exists public.colleges (
  id text primary key,
  name text not null,
  short_name text not null,
  university_affiliation text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.campuses (
  id text primary key,
  college_id text not null references public.colleges(id) on delete cascade,
  campus_name text not null,
  city text not null,
  state text not null,
  pincode text not null,
  full_address text not null,
  lat double precision not null,
  lng double precision not null,
  source text not null default 'verified-catalog',
  created_at timestamptz not null default now()
);

create table if not exists public.user_profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null,
  email text not null,
  phone text not null,
  onboarding_completed boolean not null default false,
  selected_college_id text references public.colleges(id),
  selected_campus_id text references public.campuses(id),
  discovery_lat double precision,
  discovery_lng double precision,
  discovery_radius_km integer not null default 3 check (discovery_radius_km in (1, 3, 5, 10)),
  updated_at timestamptz not null default now()
);

create table if not exists public.delivery_addresses (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  label text not null,
  address_type text not null check (address_type in ('hostel', 'pg', 'home', 'custom')),
  hostel_or_block text not null,
  room_or_landmark text not null,
  phone text not null,
  instructions text,
  city text,
  state text,
  pincode text,
  lat double precision,
  lng double precision,
  is_default boolean not null default false,
  created_at timestamptz not null default now()
);

-- Enable Row Level Security
alter table public.colleges enable row level security;
alter table public.campuses enable row level security;
alter table public.user_profiles enable row level security;
alter table public.delivery_addresses enable row level security;

-- Public read access for college & campus directory
create policy "Colleges are publicly readable"
  on public.colleges for select using (true);

create policy "Campuses are publicly readable"
  on public.campuses for select using (true);

-- Strict per-user isolation on user_profiles
create policy "Users can view own profile"
  on public.user_profiles for select using (auth.uid() = user_id);

create policy "Users can insert own profile"
  on public.user_profiles for insert with check (auth.uid() = user_id);

create policy "Users can update own profile"
  on public.user_profiles for update using (auth.uid() = user_id);

-- Strict per-user isolation on private delivery_addresses
create policy "Users can view own delivery addresses"
  on public.delivery_addresses for select using (auth.uid() = user_id);

create policy "Users can insert own delivery addresses"
  on public.delivery_addresses for insert with check (auth.uid() = user_id);

create policy "Users can update own delivery addresses"
  on public.delivery_addresses for update using (auth.uid() = user_id);

create policy "Users can delete own delivery addresses"
  on public.delivery_addresses for delete using (auth.uid() = user_id);
