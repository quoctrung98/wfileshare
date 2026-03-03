-- ============================================================
-- WFileShare - Full Schema (Part 1 + Part 2)
-- Run this entire file in the Supabase SQL Editor
-- Safe to re-run (uses IF NOT EXISTS + ON CONFLICT)
-- ============================================================

-- ===== PART 1: Files =====

create table if not exists public.files (
  id             uuid primary key default gen_random_uuid(),
  name           text not null,
  storage_key    text not null unique,
  mime_type      text not null default 'application/octet-stream',
  size_bytes     bigint not null default 0,
  download_count integer not null default 0,
  is_compressed  boolean not null default false,
  user_id        uuid,                          -- set after auth is added
  created_at     timestamptz not null default now()
);

-- Migration: add is_compressed to existing tables
alter table public.files add column if not exists is_compressed boolean not null default false;

alter table public.files enable row level security;

drop policy if exists "Public read files"               on public.files;
drop policy if exists "Public insert files"             on public.files;
drop policy if exists "Public update files"             on public.files;
drop policy if exists "Public delete files"             on public.files;
drop policy if exists "Authenticated users insert own files" on public.files;
drop policy if exists "Users update own files"          on public.files;
drop policy if exists "Users delete own files"          on public.files;

create policy "Anyone can read files"
  on public.files for select using (true);

create policy "Authenticated users insert own files"
  on public.files for insert
  to authenticated
  with check (auth.uid() = user_id);

create policy "Users update own files"
  on public.files for update
  to authenticated
  using (auth.uid() = user_id);

create policy "Users delete own files"
  on public.files for delete
  to authenticated
  using (auth.uid() = user_id);

-- Atomic download count increment
create or replace function increment_download_count(file_id uuid)
returns void language sql security definer as $$
  update public.files set download_count = download_count + 1 where id = file_id;
$$;

grant execute on function increment_download_count(uuid) to anon;
grant execute on function increment_download_count(uuid) to authenticated;

-- Storage bucket
insert into storage.buckets (id, name, public, file_size_limit)
values ('files', 'files', true, 52428800)
on conflict (id) do nothing;

drop policy if exists "Allow anon uploads"            on storage.objects;
drop policy if exists "Allow authenticated uploads"   on storage.objects;
drop policy if exists "Allow public reads"            on storage.objects;
drop policy if exists "Allow anon deletes"            on storage.objects;
drop policy if exists "Allow authenticated deletes"   on storage.objects;

create policy "Allow authenticated uploads"
  on storage.objects for insert
  to authenticated
  with check (bucket_id = 'files');

create policy "Allow public reads"
  on storage.objects for select
  to anon, authenticated
  using (bucket_id = 'files');

create policy "Allow authenticated deletes"
  on storage.objects for delete
  to authenticated
  using (bucket_id = 'files');

-- ===== PART 2: Profiles =====

create table if not exists public.profiles (
  id         uuid primary key references auth.users(id) on delete cascade,
  email      text unique not null,
  full_name  text,
  avatar_url text,
  created_at timestamptz not null default now()
);

-- Add FK from files.user_id -> profiles.id (safe if already exists)
do $$ begin
  alter table public.files
    add constraint files_user_id_fkey
    foreign key (user_id) references public.profiles(id) on delete set null;
exception when duplicate_object then null;
end $$;

alter table public.profiles enable row level security;

drop policy if exists "Profiles viewable by authenticated users" on public.profiles;
drop policy if exists "Users insert own profile"                 on public.profiles;
drop policy if exists "Users update own profile"                 on public.profiles;

create policy "Profiles viewable by authenticated users"
  on public.profiles for select to authenticated using (true);

create policy "Users insert own profile"
  on public.profiles for insert to authenticated
  with check (auth.uid() = id);

create policy "Users update own profile"
  on public.profiles for update to authenticated
  using (auth.uid() = id);

-- Auto-create profile on Google OAuth signup
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, email, full_name, avatar_url)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data->>'full_name', split_part(new.email, '@', 1)),
    new.raw_user_meta_data->>'avatar_url'
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ===== PART 3: Friendships =====

create table if not exists public.friendships (
  id           uuid primary key default gen_random_uuid(),
  requester_id uuid not null references public.profiles(id) on delete cascade,
  addressee_id uuid not null references public.profiles(id) on delete cascade,
  status       text not null default 'pending'
               check (status in ('pending', 'accepted')),
  created_at   timestamptz not null default now(),
  unique(requester_id, addressee_id)
);

alter table public.friendships enable row level security;

drop policy if exists "Users see own friendships"       on public.friendships;
drop policy if exists "Users send friend requests"      on public.friendships;
drop policy if exists "Either party can update friendship" on public.friendships;
drop policy if exists "Either party can delete friendship" on public.friendships;

create policy "Users see own friendships"
  on public.friendships for select to authenticated
  using (auth.uid() = requester_id or auth.uid() = addressee_id);

create policy "Users send friend requests"
  on public.friendships for insert to authenticated
  with check (auth.uid() = requester_id);

create policy "Either party can update friendship"
  on public.friendships for update to authenticated
  using (auth.uid() = addressee_id or auth.uid() = requester_id);

create policy "Either party can delete friendship"
  on public.friendships for delete to authenticated
  using (auth.uid() = requester_id or auth.uid() = addressee_id);

-- ===== PART 4: Messages =====

create table if not exists public.messages (
  id          uuid primary key default gen_random_uuid(),
  sender_id   uuid not null references public.profiles(id) on delete cascade,
  receiver_id uuid not null references public.profiles(id) on delete cascade,
  content     text not null,
  created_at  timestamptz not null default now(),
  read_at     timestamptz
);

alter table public.messages enable row level security;

drop policy if exists "Users see their messages"  on public.messages;
drop policy if exists "Users send messages"        on public.messages;
drop policy if exists "Receiver marks as read"     on public.messages;

create policy "Users see their messages"
  on public.messages for select to authenticated
  using (auth.uid() = sender_id or auth.uid() = receiver_id);

create policy "Users send messages"
  on public.messages for insert to authenticated
  with check (auth.uid() = sender_id);

create policy "Receiver marks as read"
  on public.messages for update to authenticated
  using (auth.uid() = receiver_id);

-- ===== PART 5: Realtime =====
-- Enable realtime for live chat and friend request notifications
alter publication supabase_realtime add table public.messages;
alter publication supabase_realtime add table public.friendships;
