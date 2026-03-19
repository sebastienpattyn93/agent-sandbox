-- FastM8 Database Schema
-- Run this in the Supabase SQL editor to set up your database.

-- ============================================================
-- EXTENSIONS
-- ============================================================
create extension if not exists "uuid-ossp";

-- ============================================================
-- TABLES
-- ============================================================

-- Public users profile (extends auth.users)
create table if not exists public.users (
  id          uuid primary key references auth.users(id) on delete cascade,
  username    text not null unique,
  created_at  timestamptz not null default now(),

  constraint username_length check (char_length(username) between 3 and 20),
  constraint username_format check (username ~ '^[a-zA-Z0-9_]+$')
);

-- Fasting sessions
create table if not exists public.fasts (
  id                    uuid primary key default uuid_generate_v4(),
  user_id               uuid not null references public.users(id) on delete cascade,
  preset                text not null check (preset in ('16:8', '18:6', '20:4', 'OMAD', '36h', '72h')),
  target_duration_hours numeric not null check (target_duration_hours > 0),
  started_at            timestamptz not null default now(),
  ended_at              timestamptz,
  created_at            timestamptz not null default now()
);

-- Reactions on fasts
create table if not exists public.reactions (
  id         uuid primary key default uuid_generate_v4(),
  fast_id    uuid not null references public.fasts(id) on delete cascade,
  user_id    uuid not null references public.users(id) on delete cascade,
  emoji      text not null check (emoji in ('🔥', '💪', '🙌')),
  created_at timestamptz not null default now(),

  unique (fast_id, user_id, emoji)
);

-- Follows
create table if not exists public.follows (
  id           uuid primary key default uuid_generate_v4(),
  follower_id  uuid not null references public.users(id) on delete cascade,
  following_id uuid not null references public.users(id) on delete cascade,
  created_at   timestamptz not null default now(),

  unique (follower_id, following_id),
  constraint no_self_follow check (follower_id <> following_id)
);

-- ============================================================
-- INDEXES
-- ============================================================
create index if not exists fasts_user_id_idx on public.fasts(user_id);
create index if not exists fasts_started_at_idx on public.fasts(started_at desc);
create index if not exists fasts_active_idx on public.fasts(user_id) where ended_at is null;
create index if not exists reactions_fast_id_idx on public.reactions(fast_id);
create index if not exists follows_follower_idx on public.follows(follower_id);
create index if not exists follows_following_idx on public.follows(following_id);

-- ============================================================
-- ROW LEVEL SECURITY
-- ============================================================
alter table public.users    enable row level security;
alter table public.fasts    enable row level security;
alter table public.reactions enable row level security;
alter table public.follows  enable row level security;

-- users: anyone can read; only owner can update
create policy "Public profiles are viewable by everyone"
  on public.users for select using (true);

create policy "Users can insert their own profile"
  on public.users for insert with check (auth.uid() = id);

create policy "Users can update their own profile"
  on public.users for update using (auth.uid() = id);

-- fasts: readable by everyone (for feed); only owner can insert/update/delete
create policy "Fasts are viewable by everyone"
  on public.fasts for select using (true);

create policy "Users can create their own fasts"
  on public.fasts for insert with check (auth.uid() = user_id);

create policy "Users can update their own fasts"
  on public.fasts for update using (auth.uid() = user_id);

create policy "Users can delete their own fasts"
  on public.fasts for delete using (auth.uid() = user_id);

-- reactions: readable by everyone; only owner can insert/delete
create policy "Reactions are viewable by everyone"
  on public.reactions for select using (true);

create policy "Users can add reactions"
  on public.reactions for insert with check (auth.uid() = user_id);

create policy "Users can remove their own reactions"
  on public.reactions for delete using (auth.uid() = user_id);

-- follows: readable by everyone; only owner can insert/delete
create policy "Follows are viewable by everyone"
  on public.follows for select using (true);

create policy "Users can follow others"
  on public.follows for insert with check (auth.uid() = follower_id);

create policy "Users can unfollow"
  on public.follows for delete using (auth.uid() = follower_id);

-- ============================================================
-- FUNCTION: enforce single active fast per user
-- ============================================================
create or replace function public.check_single_active_fast()
returns trigger language plpgsql as $$
begin
  if exists (
    select 1 from public.fasts
    where user_id = new.user_id
      and ended_at is null
      and id <> coalesce(new.id, '00000000-0000-0000-0000-000000000000'::uuid)
  ) then
    raise exception 'User already has an active fast';
  end if;
  return new;
end;
$$;

create trigger enforce_single_active_fast
  before insert on public.fasts
  for each row execute function public.check_single_active_fast();
