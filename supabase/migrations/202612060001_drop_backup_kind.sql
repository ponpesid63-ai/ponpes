-- Fitur absensi dan cadangan data dihapus: media_files kembali hanya menerima kind = 'document'.
-- Jalankan sekali di Supabase Dashboard -> SQL Editor. Gagal dengan aman bila masih ada baris kind 'backup'
-- (hapus dulu barisnya dan filenya di Drive bila memang tidak diperlukan lagi).
begin;

alter table public.media_files drop constraint if exists media_files_kind_check;
alter table public.media_files
  add constraint media_files_kind_check check (kind = 'document');

commit;
