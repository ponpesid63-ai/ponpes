# Setup Firebase, login NIS, dan backup ke Google Drive

Pembagian tugas tiga layanan:

| Layanan | Menyimpan | Catatan |
| --- | --- | --- |
| **Firebase (Firestore)** | Hanya data absensi: siswa, kartu, catatan hadir, jam absensi | Paket gratis (Spark) cukup untuk sekolah kecil |
| **Supabase** | PPDB, artikel, galeri, pengumuman, daftar file modul | Sudah berjalan |
| **Google Drive** | File modul ajar dan semua backup | Diakses lewat web (fungsi `media-api` / `media-file`), tanpa login Drive |

Perbandingan ke HTML: Firebase = "buku absen", Supabase = "lemari berkas sekolah", Drive = "gudang". Web hanya jadi pintu masuk ke ketiganya.

## A. Firebase dari awal (± 20 menit)

1. Buka <https://console.firebase.google.com> → **Create a project**. Matikan Google Analytics (tidak perlu).
2. **Project settings (ikon roda gigi) → Your apps → ikon `</>` (Web)** → beri nama → **Register app**. Salin empat nilai ini ke `.env` (atau pengaturan hosting), lalu build ulang:
   ```
   VITE_FIREBASE_API_KEY=...
   VITE_FIREBASE_AUTH_DOMAIN=...firebaseapp.com
   VITE_FIREBASE_PROJECT_ID=...
   VITE_FIREBASE_APP_ID=...
   VITE_FIREBASE_DATABASE_ID=
   ```
   Nilai ini publik, keamanan ada di *rules* (langkah 5).
3. **Build → Authentication → Get started → Sign-in method**, aktifkan dua provider: **Email/Password** (untuk admin dan laptop gerbang) dan **Anonymous** (dipakai portal siswa/wali). Provider Google **tidak dipakai**.
4. **Build → Firestore Database → Create database.** Mode **production**, lokasi `asia-southeast2` (Jakarta). Lihat **ID database** di bagian atas Console:
   - bernama `default` → biarkan `VITE_FIREBASE_DATABASE_ID` kosong (ini bawaan kode sekarang);
   - tertulis `(default)` → isi `VITE_FIREBASE_DATABASE_ID=(default)` dan, di langkah C, `FIREBASE_DATABASE_ID=(default)`.
5. **Firestore → Rules** → hapus isinya → tempel seluruh isi `firebase/firestore.rules` → **Publish**. Ulangi setiap kali file ini berubah (kali ini berubah: login NIS dan koleksi `attendanceDays`).
6. Buat akun petugas: **Authentication → Users → Add user** (email + kata sandi). Salin **User UID**-nya. Lalu di **Firestore → Start collection** `staff` → *Document ID* = UID tadi → field `role` (string) = `admin`. Untuk laptop gerbang, buat akun kedua dengan `role` = `kiosk`.
7. **Authentication → Settings → Authorized domains**: pastikan domain web sekolah ada di daftar.

## B. Supabase: migrasi dan deploy (hanya untuk Backup)

Portal siswa/wali **tidak memakai Supabase sama sekali**; seluruh pemeriksaan login ada di Firebase (aturan Firestore). Supabase dipakai untuk backup ke Drive saja.

1. **SQL Editor** → jalankan `supabase/migrations/202611260001_backup_kind.sql` (mengizinkan jenis file `backup`). Migrasi modul ajar sebelumnya (`202611190001_modul_ajar_drive.sql`) harus sudah pernah dijalankan.
2. Deploy ulang fungsi yang menerima jenis `backup`:
   ```bash
   supabase functions deploy media-api
   ```

## C. Cara login portal bekerja

Siswa mengetik NIS dan tanggal lahir. Peramban membuat akun anonim Firebase lalu menulis dokumen `portalSessions/{uid}` berisi NIS dan tanggal lahir itu. **Aturan Firestore hanya mengizinkan dokumen itu dibuat bila tanggal lahirnya sama dengan data siswa** dan siswa masih aktif. Setelah itu aturan memberi akses baca hanya untuk data NIS tersebut. Tidak ada server tambahan dan tidak perlu paket berbayar.

## D. Memakai sistem

- **Siswa**: admin → *Siswa & kartu* → tambah / impor CSV. **Tanggal lahir dan NIS wajib terisi** karena dipakai untuk login. Kolom email tidak dipakai lagi (boleh kosong).
- **Standby absen**: admin → *Standby absen*. Layar langsung siap menerima tap (pembaca USB atau NFC HP), punya mode *Otomatis / Absen masuk / Absen pulang*, tema gelap/terang, dan log yang terisi langsung dari Firebase. Laptop gerbang yang tidak login admin tetap bisa memakai `/absen` (tampilan sama).
- **Portal siswa `/siswa` dan wali `/wali`**: masuk dengan NIS + tanggal lahir siswa (data dibaca dari Firebase). Wali dengan dua anak masuk bergantian memakai NIS masing-masing.
- **Kalender libur**: admin → *Kalender libur*. Klik tanggal untuk menandai tanggal merah, libur semester, atau cuti bersama, beri keterangan, lalu *Simpan hari libur*. Hari libur tidak dihitung alpa. Akhir pekan mengikuti *Jam absensi*.
- **Pembaca RFID**: pembaca USB 13,56 MHz (EL-1356R04/R02, keluaran 10 digit desimal) langsung dikenali di *Standby absen*; nomor yang terbaca ditampilkan di layar. Daftarkan kartu dengan pembaca yang sama (*Siswa & kartu → Daftarkan kartu*) agar format nomornya sama.
- **Alpa**: hanya dihitung pada hari yang sudah ada absensinya (penanda `attendanceDays` dibuat otomatis saat ada tap atau input manual pertama pada hari itu). Sebelum ada data, kalender kosong, bukan alpa.
- **Backup**: admin → *Backup data*. Tombol *Backup absensi* (per bulan), *Backup data siswa*, dan *Backup PPDB* mengunggah CSV ke folder `backup` di Google Drive. Daftarnya bisa diunduh/dihapus dari halaman yang sama, tanpa membuka Drive. Backup hanya bisa dibuka admin (berisi data pribadi).
- **Modul ajar**: yang bertanda *Publik* bisa dibuka siapa saja lewat halaman `/modul`; yang *Admin* hanya setelah login admin. Tidak ada yang perlu login ke Google Drive.

## E. Uji sebelum dipakai

1. Login admin di `/admin` → *Absensi* terbuka (bila "akun belum punya akses", periksa dokumen `staff/UID`).
2. *Siswa & kartu* → tambah satu siswa uji dengan tanggal lahir.
3. Buka `/siswa` → NIS + tanggal lahir benar → masuk; salah → pesan gagal.
4. *Standby absen* → tempel kartu uji → muncul notifikasi dan log; buka `/wali` → hari ini tercatat hadir, hari lain **tidak** alpa.
5. *Backup data* → backup PPDB → muncul di daftar → unduh → file terbuka di Excel.

## F. Catatan keamanan dan batas

- Tanggal lahir mudah diketahui teman sekelas, dan karena pemeriksaan ada di aturan Firestore, **tidak ada pembatasan jumlah percobaan**. Orang yang menguasai skrip dan mengetahui NIS bisa menebak tanggal lahir. Untuk data kehadiran ini risikonya rendah, tetapi bila sekolah ingin lebih aman, tambahkan PIN per siswa (field di data siswa, ikut dibandingkan di aturan `portalSessions`). Pembatasan percobaan yang sebenarnya hanya bisa dengan server (Cloud Functions Firebase berbayar, atau fungsi Supabase).
- Akun siswa tidak punya akses tulis ke data absensi; hanya bisa membaca data dan absensi NIS-nya sendiri (diatur *rules*, bukan tampilan). Satu-satunya yang boleh ditulisnya adalah dokumen sesinya sendiri.
- Kuota Spark: 50.000 baca dan 20.000 tulis per hari. Tiap check-in = 1 tulis (penanda hari ditulis sekali per tanggal per perangkat); tap pulang = 1 tulis. Backup absensi per bulan membaca seluruh dokumen bulan itu, jadi jangan dijalankan berkali-kali dalam sehari bila siswa banyak.
- Backup berjalan manual dari tombol; Firebase paket gratis tidak punya penjadwalan otomatis. Biasakan tiap akhir bulan.


## Hemat kuota Firestore (indeks, cache, database)

1. Deploy aturan indeks (sekali, lalu setiap berkas indeks berubah). Instal `firebase-tools`, login, lalu dari folder utama:
   `firebase deploy --only firestore:indexes`
   Cek di Console -> Firestore -> Indexes -> Single field: field `studentName`, `className`, `status`, `method`, `checkInAt`, `checkOutAt`, `serverTime`, `note` pada `attendance` harus tampil "Exempted". Dokumen lama tidak diubah; indeks lama dibersihkan Firestore di latar belakang, ukuran penyimpanan turun bertahap.
2. `firebase.json` memakai database bernama `default`. Bila Console menampilkan `(default)`, ubah nilai `database` menjadi `(default)`.
3. Kuota gratis: dokumentasi Firebase/Google saat ini saling berbeda. Versi lama menyebut hanya `(default)` yang gratis; versi baru menyebut database pertama di proyek (apa pun ID-nya) yang gratis. Pastikan di Console -> Usage / Billing bahwa database Anda mendapat kuota gratis.
4. Daftar siswa kini hanya memuat siswa aktif; alumni dibaca hanya saat filter "Nonaktif/Semua" atau backup data siswa dipakai.
5. Rekap/backup bulanan meminta konfirmasi, dan hasilnya dipakai ulang 5 menit (centang "Ambil ulang dari Firebase" untuk memaksa).
6. Halaman Standby menampilkan hitungan baca/tulis sesi ini (perkiraan, tanpa baca yang dipicu aturan). Bila kuota habis, tap ditolak dengan pesan jelas dan dicoba lagi dengan jeda 1-10 menit.
7. Arsip data lama: menu Backup data -> "Arsipkan & hapus absensi lama". Pilih bulan yang sudah lewat, ketik frasa konfirmasi; sistem mengunggah CSV ke Drive dulu, baru menghapus persis catatan yang dicadangkan (batch 400, maksimal 15.000 per hari, sisanya lanjut besok). Penanda hari bulan itu ikut dihapus agar portal tidak menampilkan alpa palsu; riwayat bulan itu tidak tampil lagi di portal.

## Data siswa dan login portal (versi ramping)

- Di Firebase hanya tersimpan NIS, nama lengkap, kelas, nomor kartu, dan status aktif. Tanggal lahir, NISN, dan foto tidak disimpan; tanggal lahir diisi di menu Desain kartu saat mencetak.
- Login portal: pilih kelas dan nama siswa, kata sandinya NIS. Daftar nama diambil dari dokumen `directory/all` (tanpa NIS). Dokumen itu diperbarui otomatis setelah tiap perubahan siswa; jalankan tombol "Sinkronkan daftar portal" di menu Siswa & kartu sekali setelah pemasangan ini.
- Publikasikan ulang `firebase/firestore.rules` (ada aturan `directory` dan `portalSessions` baru).
- Perhatian keamanan: NIS mudah ditebak dan tidak ada pembatasan percobaan, jadi orang yang tahu nama siswa bisa mencoba menebak NIS-nya. Dokumen siswa lama masih menyimpan field lama (angkatan, telepon, dll.) sampai disimpan ulang; hapus manual di Console bila perlu.
