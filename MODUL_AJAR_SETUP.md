# Modul ajar (Google Drive) — panduan setup

Fitur ini menambahkan halaman publik **/modul** dan panel admin **Modul ajar**
(`/admin/modul-ajar`). File modul (PDF/Word/PPT/Excel/ODT, maks 20 MB) diunggah
lewat panel admin dan disimpan sebagai file di **Google Drive** milik sekolah,
bukan di bucket Supabase Storage. Hanya metadata (judul, mapel, kelas, ukuran,
status publik/privat, dll.) yang tersimpan di tabel Supabase baru `media_files`.

Tidak ada bagian lain dari situs (artikel, galeri, video, pengumuman, PPDB) yang
diubah oleh fitur ini.

## 1. Siapkan akun Google Drive

1. Buat/pakai akun Google yang akan menampung folder modul ajar (bisa akun
   pribadi sekolah atau Google Workspace).
2. Di [Google Cloud Console](https://console.cloud.google.com/), buat project
   lalu aktifkan **Google Drive API**.
3. Buat **OAuth Client ID** tipe "Desktop app" (atau "Web application" dengan
   redirect URI `https://developers.google.com/oauthplayground`).
4. Gunakan [OAuth 2.0 Playground](https://developers.google.com/oauthplayground)
   (isi Client ID/Secret milik Anda sendiri di ⚙️ kanan atas) untuk melakukan
   consent dengan scope `https://www.googleapis.com/auth/drive.file`, lalu tukar
   authorization code menjadi **refresh token**. Simpan baik-baik:
   - `GOOGLE_CLIENT_ID`
   - `GOOGLE_CLIENT_SECRET`
   - `GOOGLE_REFRESH_TOKEN`
5. (Opsional) Buat satu folder khusus di Drive untuk modul ajar, buka folder itu,
   salin ID-nya dari URL (`https://drive.google.com/drive/folders/<ID_INI>`) →
   simpan sebagai `GOOGLE_DRIVE_ROOT_FOLDER_ID`. Jika dilewati, sistem akan
   membuat folder `modul/admin` dan `modul/publik` di "My Drive" akun tersebut.

## 2. Jalankan migrasi database

Buka **Supabase Dashboard → SQL Editor**, tempel isi file
`supabase/migrations/202611190001_modul_ajar_drive.sql`, lalu jalankan.
File ini **hanya** membuat tabel `media_files`, `drive_folders`, `drive_locks`
beserta kebijakan aksesnya — tidak menyentuh tabel yang sudah ada.

## 3. Deploy dua Edge Function

Perlu [Supabase CLI](https://supabase.com/docs/guides/cli) yang sudah login dan
ter-link ke project Anda (`supabase link`).

```bash
supabase functions deploy media-api
supabase functions deploy media-file --no-verify-jwt
```

`media-file` perlu `--no-verify-jwt` karena halaman publik modul harus bisa
diunduh tanpa login; pengecekan "publik vs privat" tetap dilakukan sendiri oleh
fungsi tersebut berdasarkan kolom `visibility` di database.

## 4. Set secrets Edge Function

```bash
supabase secrets set \
  GOOGLE_CLIENT_ID=... \
  GOOGLE_CLIENT_SECRET=... \
  GOOGLE_REFRESH_TOKEN=... \
  GOOGLE_DRIVE_ROOT_FOLDER_ID=... \
  ALLOWED_ORIGINS=https://domain-sekolah-anda.sch.id
```

`SUPABASE_URL` dan `SUPABASE_SERVICE_ROLE_KEY` biasanya sudah tersedia otomatis
di environment Edge Function Supabase; `GOOGLE_DRIVE_ROOT_FOLDER_ID` boleh
dilewati jika mengikuti opsi default di langkah 1.5.

## 5. Build & deploy frontend seperti biasa

Tidak ada env var baru yang perlu ditambahkan di `.env`/Vercel untuk sisi
frontend — build & deploy seperti proses yang sudah ada (`npm run sync:vercel`
akan ikut menulis ulang `vercel.json` dengan rule baru `/media/:id` yang
mem-proxy ke fungsi `media-file`).

## Cara pakai

- **Admin** → menu **Modul ajar** di sidebar admin → isi judul/mapel/kelas →
  pilih "Hanya admin" atau "Publik" → unggah file. Status "Publik" berarti siapa
  pun yang membuka `/modul` di situs bisa mengunduhnya; file tetap disimpan di
  Drive milik sekolah, bukan dibagikan lewat share-link Google Drive biasa.
- **Pengunjung situs** → menu **Modul** di navigasi atas/footer → menampilkan
  daftar modul yang ditandai "Publik", dengan pencarian dan filter kelas.
- Menghapus modul di admin akan memindahkan file ke trash Google Drive (bukan
  dihapus permanen) dan menandainya `trashed_at` di database.

## Catatan

- Tidak ada file/kode pengujian otomatis (unit test) untuk fungsi Edge baru ini
  yang disertakan — silakan tambahkan jika diperlukan sebelum produksi.
- Lingkungan pembuatan kode ini tidak memiliki akses internet untuk menjalankan
  `npm install` / `npm run build` / `npm test`, jadi jalankan build & test lokal
  Anda sendiri sebelum deploy untuk memastikan tidak ada typo yang lolos.
