-- Mengizinkan jenis media 'backup' (cadangan absensi/PPDB) di tabel media_files.
-- Jalankan sekali di Supabase Dashboard -> SQL Editor. Aman diulang.
-- Kebijakan publik tetap hanya membaca kind = 'document' yang berstatus publik, jadi cadangan tidak pernah terbuka untuk umum.
begin;

alter table public.media_files drop constraint if exists media_files_kind_check;
alter table public.media_files
  add constraint media_files_kind_check check (kind in ('document', 'backup'));

commit;
