-- Fitur "Modul ajar": file disimpan di Google Drive, metadata di tabel ini.
-- Jalankan sekali di Supabase Dashboard -> SQL Editor (sama seperti supabase/security.sql).
-- Tidak mengubah tabel atau kebijakan yang sudah ada untuk artikel/galeri/video/pengumuman/PPDB.
begin;

create table if not exists public.media_files (
  id uuid primary key default gen_random_uuid(),
  drive_file_id text not null unique,
  kind text not null check (kind in ('document')),
  folder_path text not null,
  original_name text not null check (char_length(original_name) <= 150),
  mime_type text not null,
  size_bytes bigint not null check (size_bytes > 0),
  sha256 text not null check (sha256 ~ '^[0-9a-f]{64}$'),
  visibility text not null default 'private' check (visibility in ('public', 'private')),
  title text check (char_length(title) <= 150),
  description text check (char_length(description) <= 500),
  subject text check (char_length(subject) <= 80),
  grade text check (grade in ('7', '8', '9', 'Umum')),
  school_year text check (char_length(school_year) <= 20),
  uploaded_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  trashed_at timestamptz
);

create index if not exists media_files_kind_created_idx
  on public.media_files (kind, created_at desc) where trashed_at is null;
create index if not exists media_files_subject_idx
  on public.media_files (subject) where trashed_at is null;

-- Menyimpan ID folder Google Drive supaya struktur folder tidak dibuat ulang setiap unggahan.
create table if not exists public.drive_folders (
  path text primary key,
  drive_folder_id text not null,
  created_at timestamptz not null default now()
);

-- Kunci sementara agar dua unggahan yang bersamaan tidak membuat folder Drive duplikat.
create table if not exists public.drive_locks (
  key text primary key,
  lock_token uuid not null,
  expires_at timestamptz not null
);

alter table public.media_files enable row level security;
alter table public.drive_folders enable row level security;
alter table public.drive_locks enable row level security;

-- Hanya Edge Function (service_role) yang boleh membaca/menulis ketiga tabel ini secara langsung.
revoke all on public.media_files, public.drive_folders, public.drive_locks from anon, authenticated;
grant all on public.media_files, public.drive_folders, public.drive_locks to service_role;

create or replace function public.drive_acquire_lock(p_key text, p_token uuid, p_seconds integer default 30)
returns boolean language plpgsql security definer set search_path = '' as $$
begin
  insert into public.drive_locks(key, lock_token, expires_at)
  values (p_key, p_token, now() + make_interval(secs => greatest(5, least(p_seconds, 120))))
  on conflict (key) do update
    set lock_token = excluded.lock_token, expires_at = excluded.expires_at
    where public.drive_locks.expires_at < now();
  return exists(select 1 from public.drive_locks where key = p_key and lock_token = p_token);
end; $$;

create or replace function public.drive_release_lock(p_key text, p_token uuid)
returns void language sql security definer set search_path = '' as $$
  delete from public.drive_locks where key = p_key and lock_token = p_token;
$$;

revoke all on function public.drive_acquire_lock(text, uuid, integer) from public, anon, authenticated;
revoke all on function public.drive_release_lock(text, uuid) from public, anon, authenticated;
grant execute on function public.drive_acquire_lock(text, uuid, integer) to service_role;
grant execute on function public.drive_release_lock(text, uuid) to service_role;

-- Publik (termasuk pengunjung yang belum login) boleh membaca daftar modul yang ditandai "Publik".
-- File itu sendiri tetap disajikan lewat Edge Function media-file, tidak lewat akses tabel langsung.
grant select (id, kind, title, description, subject, grade, school_year, original_name, mime_type, size_bytes, visibility, created_at, trashed_at)
  on public.media_files to anon;

drop policy if exists "publik membaca modul publik" on public.media_files;
create policy "publik membaca modul publik" on public.media_files
  for select to anon
  using (kind = 'document' and visibility = 'public' and trashed_at is null);

commit;
