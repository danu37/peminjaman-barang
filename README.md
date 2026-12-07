# Backend PHP Native — Aplikasi Peminjaman Alat dan Barang

Stack: PHP Native 8.2, PDO MySQL, MySQL 8 / MariaDB, HTML, Tailwind CSS, JavaScript.
Tidak menggunakan Laravel atau framework backend.

## 1. Persyaratan
- XAMPP dengan PHP 8.2 dan MySQL/MariaDB.
- Extension `pdo_mysql` aktif.
- Database `db_peminjaman_barang` sudah dibuat dari SQL utama.
- Apache dan MySQL berjalan.

## 2. Instalasi
1. Ekstrak folder `peminjaman-barang-php-native` ke `C:\xampp\htdocs\`.
2. Pastikan database utama sudah dibuat dan semua tabel, function, trigger, procedure, dan view pada SQL utama berhasil dibuat.
3. Buka phpMyAdmin, pilih database `db_peminjaman_barang`, lalu import `database/extra.sql` satu kali untuk membuat tabel token.
4. Periksa `config/database.php`. Default XAMPP: host `127.0.0.1`, user `root`, password kosong.
5. Akses `http://localhost/peminjaman-barang-php-native/frontend/`.
6. API tersedia pada `http://localhost/peminjaman-barang-php-native/public/api`.

## 3. URL API
Base URL:
`http://localhost/peminjaman-barang-php-native/public/api`

Contoh:
- `GET /health`
- `POST /login`
- `POST /logout`
- `GET /profile`
- `GET /users`
- `GET /kategori`
- `GET /barang`
- `GET /barcode/BRG-001`
- `GET /peminjaman`
- `POST /peminjaman`
- `POST /peminjaman/1/setujui`
- `POST /peminjaman/1/tolak`
- `GET /pengembalian`
- `POST /pengembalian`
- `GET /dashboard`
- `GET /laporan/peminjaman`
- `GET /laporan/inventaris`
- `GET /laporan/terlambat`
- `GET /laporan/aktivitas`

Semua endpoint kecuali `/login` dan `/health` membutuhkan header:
`Authorization: Bearer TOKEN`

Untuk request JSON gunakan:
`Content-Type: application/json`

## 4. Akun sampel SQL
Jika masih memakai data sampel dari SQL:
- admin / admin123
- petugas1 / petugas123
- siswa1 / siswa123
- siswa2 / siswa123

Password SHA-256 dari SQL sampel akan diverifikasi pada login pertama dan otomatis di-upgrade ke `password_hash()` PHP. Password pengguna baru selalu disimpan dengan `password_hash()`.

## 5. Contoh request

### Login
POST `/login`
```json
{"username":"admin","password":"admin123"}
```

### Buat barang (admin atau petugas)
POST `/barang`
```json
{
  "id_kategori": 1,
  "kode_barang": "BRG-010",
  "nama_barang": "Keyboard USB",
  "stok": 10,
  "kondisi": "baik",
  "keterangan": "Inventaris lab"
}
```

### Ajukan peminjaman (peminjam)
POST `/peminjaman`
```json
{
  "id_barang": 1,
  "jumlah": 1,
  "tgl_pinjam": "2026-12-08",
  "tgl_kembali_rencana": "2026-12-10"
}
```

### Setujui peminjaman (admin/petugas)
POST `/peminjaman/1/setujui`
Body tidak diperlukan.

### Tolak peminjaman (admin/petugas)
POST `/peminjaman/1/tolak`
```json
{"catatan":"Barang sedang digunakan."}
```

### Proses pengembalian (admin/petugas)
POST `/pengembalian`
```json
{
  "id_peminjaman": 1,
  "tgl_kembali": "2026-12-11",
  "kondisi_kembali": "baik",
  "catatan": "Dikembalikan lengkap."
}
```

## 6. Role & akses
- `admin`: seluruh pengelolaan user, kategori, barang, dashboard dan laporan.
- `petugas`: melihat data, menambah barang, memproses persetujuan/penolakan/pengembalian, dashboard dan laporan.
- `peminjam`: melihat barang/kategori, melihat peminjaman miliknya, membuat pengajuan.

## 7. Catatan penting database
- Backend ini menggunakan tabel, kolom, function, trigger, dan view dari SQL utama yang diberikan.
- Tabel tambahan `api_tokens` dibuat melalui `database/extra.sql`.
- Saat pengembalian dibuat, trigger `trg_pengembalian_ai` dari SQL utama otomatis menambah stok dan mengubah status menjadi `dikembalikan`. Jangan menambah stok lagi dari PHP karena akan terjadi penambahan ganda.
- Persetujuan mengurangi stok melalui transaksi PHP. Trigger log aktivitas pada tabel peminjaman tetap berjalan.
- Maksimal 3 peminjaman aktif dicek di dalam transaksi.
- Jangan menjalankan SQL utama berulang kali pada database berisi data. SQL utama bukan script migrasi idempotent.

## 8. Troubleshooting
- `could not find driver`: aktifkan `extension=pdo_mysql` di `php.ini`, restart Apache.
- `Database connection failed`: periksa MySQL aktif dan kredensial di `config/database.php`.
- 404 untuk API: gunakan URL dengan `/public/api`, pastikan Apache `mod_rewrite` aktif bila menggunakan rewrite.
- Token tidak terbaca di Apache: pastikan header Authorization diteruskan oleh konfigurasi Apache; XAMPP biasanya meneruskannya sebagai `HTTP_AUTHORIZATION`.
- Error view tidak ditemukan: pastikan seluruh SQL utama, termasuk view, sudah dijalankan.
- Endpoint dashboard untuk peminjam ditolak sesuai role.

## 9. Catatan produksi
Ini starter project untuk praktik sekolah/lokal. Sebelum deployment, gunakan HTTPS, pindahkan konfigurasi rahasia ke environment variables, tambahkan rate limiting login, audit log untuk perubahan data, dan konfigurasi CORS/Apache yang ketat. Tailwind CDN cocok untuk prototipe; untuk produksi gunakan build Tailwind.
