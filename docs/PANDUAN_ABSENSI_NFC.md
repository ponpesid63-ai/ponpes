# Panduan absensi kartu NFC

> **Pembaruan:** login portal siswa/wali sekarang memakai **NIS + tanggal lahir** (bukan Google, tanpa Supabase), ada halaman **Standby absen** di admin, dan **Backup data** ke Google Drive. Langkah pemasangan Firebase dari awal, rahasia server, dan perintah deploy ada di [`SETUP_FIREBASE_DRIVE.md`](SETUP_FIREBASE_DRIVE.md). Bagian di bawah yang menyebut Google/email wali sudah tidak berlaku.

Modul ini menambah tiga hal ke web sekolah: **stasiun absen** di gerbang (`/absen`), **Portal Siswa** (`/siswa`) dan **Portal Wali Murid** (`/wali`), serta menu admin **Absensi, Siswa & kartu, Desain kartu, Jam absensi**.

| Data | Disimpan di |
| --- | --- |
| Absensi, data siswa, nomor kartu | Firebase (Firestore) |
| PPDB, artikel, galeri, pengumuman | Supabase (sudah ada) |
| Modul ajar, berkas cadangan | Google Drive (sudah ada, lewat menu Modul ajar) |
| Foto siswa di kartu | **Tidak disimpan di mana pun**, hanya ada di peramban saat kartu didesain |

## 1. Alat yang dibeli

Harga di bawah adalah yang terlihat di Tokopedia saat riset (25 Nov 2026) dan bisa berubah. Cek ulang sebelum membeli.

**Pembaca kartu (pilih satu jenis untuk daftar kartu dan absen)**

- **Pembaca USB "keyboard emulation" 13,56 MHz.** Colok ke laptop/PC di gerbang, tanpa driver. Saat kartu ditempel, alat mengetik nomor kartu lalu Enter, dan halaman `/absen` menangkapnya. Contoh di Tokopedia: toko *electron* (EL-1356R04 ±Rp90 ribu, EL-1356R02 ±Rp104 ribu), atau "Windows USB RFID Reader 13.56MHz plug n play" ±Rp172 ribu.
- **Tanyakan ke penjual sebelum bayar:** "Apakah membaca kartu NTAG215 / UID 7 byte, dan outputnya keyboard?" Beberapa pembaca murah hanya membaca kartu 4 byte (Mifare Classic).
- **Jangan beli ACR122U** untuk keperluan ini. Alat itu memakai driver smart card, bukan keyboard, sehingga tidak bisa dibaca oleh halaman web.
- **Tanpa beli alat:** HP Android dengan NFC dan Chrome bisa jadi pembaca (tombol "Nyalakan NFC HP" di `/absen`). Syaratnya situs memakai HTTPS dan kartu bertipe NTAG. Cocok untuk uji coba, kurang praktis untuk antrean pagi.

**Kartu**

- Pilih **NTAG215 atau NTAG216** (PVC putih ukuran kartu, 85,6 × 54 mm). Ini cocok untuk pembaca USB dan juga untuk HP Android. Contoh harga: NTAG216 ±Rp7.200 per kartu (toko vstindonesia). Mifare Ultralight EV1 ±Rp6.400.
- Kartu Mifare Classic 1K lebih murah (±Rp2.300 sampai Rp5.000), cocok hanya bila memakai pembaca USB. HP Android lewat Web NFC tidak bisa diandalkan membacanya.
- Nomor kartu mudah ditiru dengan alat khusus. Untuk absensi sekolah risikonya kecil, tetapi jangan dipakai untuk pembayaran atau akses ruangan sensitif.

**Tempat pesan cetak kartu**

Saya tidak menemukan vendor di Indonesia yang bisa saya pastikan melakukan cetak desain di atas kartu ber-chip NFC, jadi ini cara aman yang bisa Anda tempuh:

1. Beli **1 pembaca + 5 kartu contoh** dulu dan uji seluruh alurnya (langkah 4).
2. Cari di Tokopedia/Shopee dengan kata kunci "cetak kartu pelajar NFC", "cetak ID card RFID NTAG215", atau "kartu member NFC custom". Ada banyak percetakan ID card PVC (Rp4.400 sampai Rp25.000 per kartu untuk kartu biasa tanpa chip, sebagai pembanding).
3. Kirim file PNG dari menu **Desain kartu** (depan + belakang, 300 dpi). Minta: *bahan PVC ber-chip NTAG215, dua sisi, glossy, CR80*, dan **minta 1 kartu contoh** sebelum pesan massal.
4. Alternatif: beli kartu NFC polos, lalu serahkan ke percetakan ID card untuk dicetak. Pastikan mereka mau mencetak di kartu tebal ber-chip.
5. Beli juga ID card holder + tali (±Rp16 ribu per set).

## 2. Menyiapkan Firebase (sekitar 15 menit)

1. Buka <https://console.firebase.google.com>, **Add project** (matikan Google Analytics, tidak perlu).
2. **Build → Firestore Database → Create database**, pilih lokasi `asia-southeast2` (Jakarta), mode *production*.
3. **Build → Authentication → Get started**, aktifkan provider **Email/Password** dan **Google**.
4. Di Authentication → Settings → Authorized domains, tambahkan domain web sekolah.
5. **Project settings → Your apps → Web (`</>`)**, daftarkan app, lalu salin `apiKey`, `authDomain`, `projectId`, `appId` ke `.env` (nama variabel ada di `.env.example`). Di hosting (Vercel/Netlify/Cloudflare) isi variabel yang sama.
6. **Firestore → Rules**: tempel isi `firebase/firestore.rules`, lalu **Publish**.
7. **Authentication → Users → Add user**: buat dua akun, misalnya `admin-absen@…` dan `gerbang@…` (email apa saja, tidak harus asli).
8. **Firestore → Start collection** `staff`. Buat dokumen dengan *Document ID* = **UID** akun (lihat di tab Users), field `role` (string): `admin` untuk akun admin, `kiosk` untuk akun gerbang.
9. `npm run build`, lalu deploy seperti biasa.

Paket gratis Firebase (Spark) memberi 50 ribu baca dan 20 ribu tulis per hari. Satu tap memakai sekitar 2-4 operasi (lebih sedikit bila kartu/catatan masih ada di cache perangkat), jadi cukup untuk ratusan siswa. Spark tidak bisa menagih biaya.

## 3. Alur harian

- **Admin → Siswa & kartu**: tambah siswa (nama, kelas seperti *Aurora*, angkatan, jenis kelamin, tanggal lahir, nomor telepon, email wali) atau **Impor CSV**. Lalu tekan **Daftarkan kartu** dan tempel kartu ke pembaca.
- **Satu kartu untuk 3 tahun:** kartu tidak mencetak tahun ajaran, dan nomor kartu terikat ke siswa, bukan ke tahun. Tiap akhir tahun cukup pakai **Ganti nama kelas** bila nama kelas berubah (kartu fisik tetap berlaku, tetapi nama kelas yang tercetak akan usang, jadi sebaiknya nama kelas tetap sama selama 3 tahun). Saat siswa lulus, tekan **Luluskan angkatan**: kartunya langsung ditolak di gerbang, riwayat absensi tetap tersimpan.
- **Admin → Desain kartu**: kartu laki-laki memakai desain *putra*, perempuan memakai desain *putri*, otomatis dari data. Foto dimasukkan lewat tombol di halaman ini (satu per satu, atau massal dengan nama berkas = NIS, misalnya `2025001.jpg`). Foto tidak dikirim ke server.
- **Gerbang**: buka `https://domain-sekolah/absen` di laptop yang terpasang pembaca, masuk dengan akun `kiosk`, tekan **Mulai absensi**. Tap pertama = masuk (Hadir/Terlambat sesuai Jam absensi), tap kedua setelah jam pulang = pulang. Bila internet putus, tap disimpan dan dikirim saat online kembali.
- **Wali murid**: buka `/wali`, masuk dengan Google memakai email yang didaftarkan admin, lalu lihat kalender kehadiran anak. **Siswa**: `/siswa` untuk kartu digital dan riwayat sendiri.
- **Izin/sakit**: Admin → Absensi → Ubah.
- **Cadangan**: Admin → Absensi → *Rekap & cadangan bulan ini* mengunduh dua berkas CSV. Unggah ke folder Google Drive sekolah tiap akhir bulan.

## 4. Uji sebelum pesan massal

1. Daftarkan 1 siswa dan 1 kartu contoh, tap di `/absen`: harus muncul "Selamat datang".
2. Tap lagi: harus muncul "Sudah tercatat".
3. Masuk `/wali` dengan email wali: harus muncul hari ini sebagai Hadir.
4. Cabut kabel internet, tap, colok lagi: tap harus tercatat setelah online.

Jika nomor kartu di halaman pendaftaran berbeda dari saat absen, berarti alat yang dipakai berbeda. Pakai pembaca yang sama untuk keduanya.

## 5. Catatan keamanan

- Keamanan data ada di `firebase/firestore.rules`, bukan di kunci Firebase yang publik. Wali dan siswa hanya bisa membaca data milik mereka sendiri. Perangkat gerbang hanya bisa mencatat tap.
- Login Google lewat pop-up membutuhkan `https://apis.google.com` di CSP dan `Cross-Origin-Opener-Policy: same-origin-allow-popups`. Keduanya sudah diatur di `config/security.ts`. Setelah memperbarui kode, jalankan `npm run sync:vercel` bila memakai Vercel.
- Email wali harus akun Google (Gmail) agar bisa masuk.
