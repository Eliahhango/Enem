-- Optional Supabase Postgres schema for Kora OS
create extension if not exists pgcrypto;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text,
  handle text,
  role text,
  bio text default '',
  avatar_url text,
  created_at timestamptz not null default now()
);

create table if not exists public.posts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  category text not null default 'Community',
  content text not null check (char_length(content) between 1 and 5000),
  file_name text,
  file_size text,
  created_at timestamptz not null default now()
);

create table if not exists public.studio_projects (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  sector text not null default 'Government',
  description text default '',
  status text not null default 'Planning',
  progress int not null default 15,
  created_at timestamptz not null default now()
);

create table if not exists public.marketplace_listings (
  id uuid primary key default gen_random_uuid(),
  seller_id uuid references auth.users(id) on delete set null,
  title text not null,
  description text default '',
  price numeric(12,2) not null default 0 check (price >= 0),
  currency text not null default 'TZS',
  category text not null default 'Digital',
  active boolean not null default true,
  created_at timestamptz not null default now()
);

alter table public.profiles enable row level security;
alter table public.posts enable row level security;
alter table public.studio_projects enable row level security;
alter table public.marketplace_listings enable row level security;

create policy "Profiles are publicly readable" on public.profiles for select using (true);
create policy "Users insert own profile" on public.profiles for insert with check (auth.uid() = id);
create policy "Users update own profile" on public.profiles for update using (auth.uid() = id);

create policy "Posts are publicly readable" on public.posts for select using (true);
create policy "Signed-in users create own posts" on public.posts for insert with check (auth.uid() = user_id);
create policy "Users update own posts" on public.posts for update using (auth.uid() = user_id);
create policy "Users delete own posts" on public.posts for delete using (auth.uid() = user_id);

create policy "Users read own studio projects" on public.studio_projects for select using (auth.uid() = user_id);
create policy "Users create own studio projects" on public.studio_projects for insert with check (auth.uid() = user_id);
create policy "Users update own studio projects" on public.studio_projects for update using (auth.uid() = user_id);
create policy "Users delete own studio projects" on public.studio_projects for delete using (auth.uid() = user_id);

create policy "Active listings are public" on public.marketplace_listings for select using (active = true);
create policy "Users create own listings" on public.marketplace_listings for insert with check (auth.uid() = seller_id);
create policy "Sellers update own listings" on public.marketplace_listings for update using (auth.uid() = seller_id);
create policy "Sellers delete own listings" on public.marketplace_listings for delete using (auth.uid() = seller_id);
