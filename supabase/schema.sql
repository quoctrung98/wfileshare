-- ============================================================
-- WFileShare - Supabase Schema
-- Run this entire file in the Supabase SQL Editor
-- ============================================================

-- Files metadata table
create table if not exists public.files (
  id             uuid primary key default gen_random_uuid(),
  name           text not null,
  storage_key    text not null unique,
  mime_type      text not null default 'application/octet-stream',
  size_bytes     bigint not null default 0,
  download_count integer not null default 0,
  created_at     timestamptz not null default now()
);

-- Row Level Security
alter table public.files enable row level security;

create policy "Public read files"
  on public.files for select
  using (true);

create policy "Public insert files"
  on public.files for insert
  with check (true);

create policy "Public update files"
  on public.files for update
  using (true)
  with check (true);

create policy "Public delete files"
  on public.files for delete
  using (true);

-- Atomic download count increment (avoids race conditions)
create or replace function increment_download_count(file_id uuid)
returns void
language sql
security definer
as $$
  update public.files
  set download_count = download_count + 1
  where id = file_id;
$$;

grant execute on function increment_download_count(uuid) to anon;
grant execute on function increment_download_count(uuid) to authenticated;

-- ============================================================
-- Storage bucket setup
-- Run this after the table creation above
-- ============================================================

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'files',
  'files',
  true,
  52428800,  -- 50 MB in bytes
  null       -- allow all mime types
)
on conflict (id) do nothing;

-- Storage RLS policies
create policy "Allow anon uploads"
  on storage.objects for insert
  to anon, authenticated
  with check (bucket_id = 'files');

create policy "Allow public reads"
  on storage.objects for select
  to anon, authenticated
  using (bucket_id = 'files');

create policy "Allow anon deletes"
  on storage.objects for delete
  to anon, authenticated
  using (bucket_id = 'files');
