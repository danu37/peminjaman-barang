# AGENTS.md
# SISTEM INFORMASI PEMINJAMAN ALAT DAN BARANG

## 1. IDENTITAS PROYEK

Nama aplikasi: Sistem Informasi Peminjaman Alat dan Barang

Database: `db_peminjaman_barang`

Teknologi:
- Backend: PHP Native 8.2
- Database: MySQL 8.0
- Database Connection: PDO
- Frontend: HTML5
- Styling: CSS3 + Tailwind CSS
- JavaScript: Vanilla JavaScript (ES6+)
- Server: XAMPP Apache
- Arsitektur: Modular MVC sederhana (tanpa framework)

**ATURAN UTAMA:**
- Jangan menggunakan Laravel, CodeIgniter, atau framework PHP lainnya.
- Jangan menggunakan React, Vue, atau framework JavaScript.
- Gunakan PHP Native dengan PDO.
- Gunakan Tailwind CSS untuk styling antarmuka.
- Gunakan JavaScript murni untuk interaksi frontend.
- Pastikan seluruh fitur terhubung dengan database.
- Jangan membuat tabel baru tanpa kebutuhan dan persetujuan.
- Jangan mengubah struktur database yang sudah tersedia tanpa alasan kuat.

---

## 2. STRUKTUR DATABASE

Database menggunakan nama `db_peminjaman_barang`.

Terdapat 6 tabel utama:

### A. users
Menyimpan data pengguna aplikasi.

Kolom:
- id_user (PK)
- nama_lengkap
- username
- password
- role (admin, petugas, peminjam)
- no_telp
- status (aktif, nonaktif)
- created_at

### B. kategori
Menyimpan kategori barang.

Kolom:
- id_kategori (PK)
- nama_kategori
- deskripsi

### C. barang
Menyimpan inventaris barang.

Kolom:
- id_barang (PK)
- id_kategori (FK)
- kode_barang
- barcode
- nama_barang
- stok
- kondisi (baik, rusak ringan, rusak berat)
- keterangan

Catatan:
- Barcode harus unik.
- Kode barang harus unik.
- Stok tidak boleh negatif.
- Setiap barang harus memiliki kategori.

### D. peminjaman
Menyimpan transaksi pengajuan peminjaman.

Kolom:
- id_peminjaman (PK)
- id_user (FK)
- id_barang (FK)
- id_petugas (FK, nullable)
- jumlah
- tgl_pengajuan
- tgl_pinjam
- tgl_kembali_rencana
- status (menunggu, disetujui, ditolak, dikembalikan)
- catatan

### E. pengembalian
Menyimpan transaksi pengembalian barang.

Kolom:
- id_pengembalian (PK)
- id_peminjaman (FK, UNIQUE)
- id_petugas (FK)
- tgl_kembali
- kondisi_kembali
- hari_terlambat
- denda
- catatan

### F. log_aktivitas
Mencatat aktivitas pengguna.

Kolom:
- id_log (PK)
- id_user (FK, nullable)
- aktivitas
- keterangan
- waktu

### Database Objects

Selain tabel, database sudah memiliki:

**Functions:**
- fn_hitung_denda()
- fn_pinjam_aktif()

**Stored Procedures:**
- sp_ajukan_peminjaman()
- sp_setujui_peminjaman()
- sp_tolak_peminjaman()
- sp_proses_pengembalian()

**Triggers:**
- trg_alat_bu_cek_stok
- trg_peminjaman_ai_log
- trg_peminjaman_au_log
- trg_pengembalian_ai
- trg_barang_bi_barcode

**Views:**
- v_laporan_peminjaman
- v_inventaris_barang

**Indexes:**
- idx_peminjaman_status
- idx_barang_nama
- idx_log_waktu

Jangan membuat ulang objek database yang sudah tersedia.

---

## 3. STRUKTUR FOLDER PROYEK

Gunakan struktur folder modular berikut:

```text
peminjaman-barang/
│
├── app/
│   ├── config/
│   │   ├── database.php
│   │   └── app.php
│   │
│   ├── controllers/
│   │   ├── AuthController.php
│   │   ├── DashboardController.php
│   │   ├── UserController.php
│   │   ├── KategoriController.php
│   │   ├── BarangController.php
│   │   ├── PeminjamanController.php
│   │   ├── PengembalianController.php
│   │   └── LaporanController.php
│   │
│   ├── models/
│   │   ├── User.php
│   │   ├── Kategori.php
│   │   ├── Barang.php
│   │   ├── Peminjaman.php
│   │   ├── Pengembalian.php
│   │   └── LogAktivitas.php
│   │
│   ├── services/
│   │   ├── AuthService.php
│   │   ├── PeminjamanService.php
│   │   ├── PengembalianService.php
│   │   └── BarcodeService.php
│   │
│   ├── middleware/
│   │   ├── AuthMiddleware.php
│   │   ├── RoleMiddleware.php
│   │   └── CsrfMiddleware.php
│   │
│   ├── helpers/
│   │   ├── auth.php
│   │   ├── response.php
│   │   ├── validation.php
│   │   └── format.php
│   │
│   └── views/
│       ├── layouts/
│       ├── components/
│       ├── auth/
│       ├── admin/
│       ├── petugas/
│       └── peminjam/
│
├── public/
│   ├── index.php
│   ├── .htaccess
│   ├── assets/
│   │   ├── css/
│   │   ├── js/
│   │   └── images/
│   └── uploads/
│
├── routes/
│   └── web.php
│
├── storage/
│   └── logs/
│
├── database/
│   └── README.md
│
├── .env
├── .env.example
├── .gitignore
└── README.md
```

Pastikan struktur dapat berkembang tanpa mencampurkan query database, logika bisnis, dan tampilan HTML dalam satu file.

---

## 4. SISTEM AUTENTIKASI

Buat sistem autentikasi menggunakan PHP Session.

Fitur:
- Login menggunakan username dan password.
- Logout.
- Session management.
- Role-based access control.
- Proteksi halaman berdasarkan role.
- Status akun nonaktif tidak boleh login.
- Session ID harus diregenerasi setelah login.

Gunakan:
- `password_hash()` untuk menyimpan password baru.
- `password_verify()` untuk memverifikasi password.
- `session_regenerate_id(true)` setelah login.

**Perhatian password database:**

Data sampel awal menggunakan SHA2-256 dari MySQL. Implementasikan kompatibilitas login untuk password sampel tersebut menggunakan `hash('sha256', $password)`, kemudian migrasikan hash yang valid ke `password_hash()` setelah login berhasil.

Jangan menyimpan password dalam bentuk plaintext.

---

## 5. HAK AKSES PENGGUNA

Terdapat tiga role utama.

### Admin

Memiliki seluruh hak akses:
- Dashboard.
- Manajemen pengguna.
- Manajemen kategori.
- Manajemen barang.
- Manajemen peminjaman.
- Persetujuan peminjaman.
- Penolakan peminjaman.
- Pengembalian barang.
- Laporan.
- Log aktivitas.

### Petugas

Memiliki hak akses:
- Dashboard petugas.
- Melihat data barang.
- Melihat kategori.
- Melihat pengajuan peminjaman.
- Menyetujui peminjaman.
- Menolak peminjaman.
- Memproses pengembalian.
- Melihat laporan.
- Melihat riwayat aktivitas yang diizinkan.

Petugas tidak boleh mengelola akun admin.

### Peminjam

Memiliki hak akses:
- Dashboard peminjam.
- Melihat daftar barang.
- Melihat detail barang.
- Mengajukan peminjaman.
- Melihat status pengajuan.
- Melihat riwayat peminjaman.
- Melihat informasi denda.
- Melihat riwayat pengembalian.
- Mengubah profil sendiri.

Peminjam tidak boleh menyetujui atau menolak pengajuan.

Semua pemeriksaan hak akses wajib dilakukan di backend, bukan hanya menyembunyikan tombol di frontend.

---

## 6. FITUR APLIKASI

### A. Dashboard

Buat dashboard berbeda berdasarkan role.

Informasi dashboard:
- Total pengguna.
- Total barang.
- Total kategori.
- Total stok tersedia.
- Peminjaman menunggu.
- Peminjaman disetujui.
- Peminjaman ditolak.
- Barang sedang dipinjam.
- Total pengembalian.
- Total denda.

Gunakan Chart.js apabila diperlukan untuk visualisasi statistik.

### B. Manajemen Pengguna

Fitur:
- Tambah pengguna.
- Edit pengguna.
- Hapus pengguna dengan memperhatikan relasi database.
- Cari pengguna.
- Filter berdasarkan role.
- Filter status aktif/nonaktif.
- Validasi username unik.
- Pengelolaan password.

### C. Manajemen Kategori

Fitur:
- Tambah kategori.
- Edit kategori.
- Hapus kategori jika tidak memiliki relasi barang.
- Pencarian kategori.
- Detail kategori.

### D. Manajemen Barang

Fitur:
- Tambah barang.
- Edit barang.
- Hapus barang dengan memperhatikan relasi peminjaman.
- Daftar barang.
- Detail barang.
- Pencarian barang.
- Filter kategori.
- Filter kondisi.
- Informasi stok.
- Input barcode.
- Pemindaian barcode menggunakan scanner.

Gunakan barcode sebagai identitas tambahan barang.

Pastikan barcode tidak duplikat.

### E. Peminjaman Barang

Alur peminjaman:

1. Peminjam login.
2. Peminjam memilih barang.
3. Peminjam memasukkan jumlah.
4. Peminjam menentukan tanggal pinjam.
5. Peminjam menentukan tanggal rencana kembali.
6. Sistem memvalidasi jumlah dan tanggal.
7. Sistem memeriksa batas maksimal tiga peminjaman aktif.
8. Sistem menyimpan pengajuan dengan status `menunggu`.
9. Petugas memeriksa pengajuan.
10. Petugas menyetujui atau menolak pengajuan.

Gunakan stored procedure `sp_ajukan_peminjaman()`.

### F. Persetujuan Peminjaman

Gunakan stored procedure `sp_setujui_peminjaman()`.

Ketika disetujui:
- Pastikan pengajuan berstatus menunggu.
- Pastikan stok mencukupi.
- Kurangi stok sesuai jumlah peminjaman.
- Simpan ID petugas.
- Ubah status menjadi `disetujui`.

**PENTING:** Pengurangan stok dilakukan oleh stored procedure database. Jangan mengurangi stok kembali dari PHP karena dapat menyebabkan stok berkurang dua kali.

### G. Penolakan Peminjaman

Gunakan `sp_tolak_peminjaman()`.

Ketika ditolak:
- Status menjadi `ditolak`.
- Simpan ID petugas.
- Simpan alasan penolakan.
- Catat aktivitas secara otomatis melalui trigger.

### H. Pengembalian Barang

Gunakan stored procedure `sp_proses_pengembalian()`.

Fitur:
- Pilih transaksi peminjaman.
- Input tanggal pengembalian.
- Input kondisi barang.
- Input catatan.
- Hitung keterlambatan.
- Hitung denda.
- Simpan data pengembalian.

Ketentuan denda:

Rp2.000 per hari per barang.

Rumus:

`Denda = Hari Terlambat × Jumlah Barang × 2.000`

**PENTING:**
- Pengembalian hanya dapat dilakukan untuk peminjaman berstatus `disetujui`.
- Satu peminjaman hanya boleh memiliki satu pengembalian.
- Trigger database otomatis menambahkan stok.
- Trigger database otomatis mengubah status menjadi `dikembalikan`.
- Jangan menambahkan stok kembali dari PHP.

### I. Laporan

Buat laporan:
- Laporan seluruh peminjaman.
- Laporan pengembalian.
- Laporan barang.
- Laporan keterlambatan.
- Laporan denda.
- Laporan berdasarkan tanggal.
- Laporan berdasarkan status.
- Laporan berdasarkan peminjam.

Gunakan view:
- `v_laporan_peminjaman`
- `v_inventaris_barang`

Sediakan fitur:
- Filter tanggal.
- Filter status.
- Pencarian.
- Cetak laporan.
- Export PDF atau Excel jika diperlukan.

### J. Log Aktivitas

Gunakan tabel `log_aktivitas`.

Catat aktivitas penting:
- Login.
- Logout.
- Tambah barang.
- Edit barang.
- Tambah pengguna.
- Pengajuan peminjaman.
- Persetujuan peminjaman.
- Penolakan peminjaman.
- Pengembalian barang.

Jangan membuat duplikasi pencatatan untuk aktivitas yang sudah ditangani trigger database.

---

## 7. ATURAN BUSINESS LOGIC

Wajib mengikuti aturan berikut:

1. Maksimal tiga peminjaman aktif per pengguna.
2. Peminjaman aktif adalah status `menunggu` dan `disetujui`.
3. Jumlah peminjaman harus lebih dari nol.
4. Tanggal kembali tidak boleh lebih awal dari tanggal pinjam.
5. Stok barang tidak boleh negatif.
6. Peminjaman harus disetujui sebelum barang dapat dikembalikan.
7. Barang yang sudah dikembalikan tidak boleh diproses kembali.
8. Satu transaksi peminjaman hanya boleh memiliki satu pengembalian.
9. Denda dihitung otomatis berdasarkan keterlambatan.
10. Semua transaksi penting harus tercatat.
11. Barang yang masih memiliki relasi transaksi tidak boleh dihapus secara sembarangan.
12. Akun nonaktif tidak boleh menggunakan aplikasi.

---

## 8. BACKEND DAN KEAMANAN

Gunakan PDO dengan prepared statements.

Contoh koneksi:

```php
$pdo = new PDO(
    "mysql:host=localhost;dbname=db_peminjaman_barang;charset=utf8mb4",
    "root",
    "",
    [
        PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
        PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
        PDO::ATTR_EMULATE_PREPARES => false
    ]
);
```

Ketentuan keamanan:

- Gunakan prepared statements.
- Validasi seluruh input backend.
- Gunakan htmlspecialchars() saat menampilkan data.
- Implementasikan CSRF token.
- Cegah SQL Injection.
- Cegah XSS.
- Terapkan autentikasi dan otorisasi.
- Jangan menampilkan error database kepada pengguna.
- Simpan konfigurasi sensitif di `.env`.
- Gunakan transaksi database untuk proses yang membutuhkan konsistensi.
- Validasi file upload.
- Batasi ukuran file upload.
- Lindungi halaman dari akses tanpa autentikasi.

---

## 9. FRONTEND DAN UI/UX

Gunakan HTML5, Tailwind CSS, CSS3, dan Vanilla JavaScript.

### Konsep desain

Buat desain modern, profesional, minimalis, dan nyaman dilihat.

Referensi visual:
- Dashboard admin modern.
- Sidebar navigasi.
- Topbar.
- Tabel data.
- Form input.
- Modal konfirmasi.
- Badge status.
- Statistik dashboard.

### Warna desain

Gunakan kombinasi:
- Primary: Emerald Green.
- Secondary: Forest Green.
- Background: Slate 50.
- Surface: White.
- Text: Slate 800.
- Muted: Slate 500.
- Danger: Red.
- Warning: Amber.
- Success: Green.

### Komponen UI

Buat komponen yang dapat digunakan kembali:
- Sidebar.
- Navbar.
- Breadcrumb.
- Card statistik.
- Data table.
- Pagination.
- Search input.
- Filter dropdown.
- Modal.
- Alert.
- Toast notification.
- Form input.
- Status badge.
- Loading state.
- Empty state.

### Responsivitas

Pastikan aplikasi nyaman digunakan pada:
- Desktop.
- Laptop.
- Tablet.
- Smartphone.

Jangan membuat tampilan terlalu ramai dengan card berlebihan.

Gunakan Tailwind CSS secara konsisten.

---

## 10. ROUTING

Gunakan routing sederhana menggunakan PHP Native.

Contoh URL:

```text
/login
/logout
/dashboard

/admin/users
/admin/categories
/admin/items
/admin/loans
/admin/returns
/admin/reports

/petugas/loans
/petugas/returns
/petugas/reports

/peminjam/items
/peminjam/loans
/peminjam/history
/peminjam/profile
```

Implementasikan routing melalui `public/index.php` dan `routes/web.php`.

Setiap route wajib memiliki middleware autentikasi dan pemeriksaan role sesuai kebutuhan.

---

## 11. STANDAR CODING

Ikuti prinsip:
- Clean Code.
- Separation of Concerns.
- DRY (Don't Repeat Yourself).
- Single Responsibility Principle.
- Reusable Components.
- Consistent Naming Convention.

Ketentuan:
- Gunakan nama class dan method yang jelas.
- Hindari file PHP terlalu panjang.
- Pisahkan query database dari tampilan.
- Gunakan service untuk proses bisnis.
- Gunakan controller untuk menangani request.
- Gunakan model untuk akses data.
- Gunakan helper untuk fungsi umum.
- Hindari duplikasi kode.
- Berikan komentar pada logika yang kompleks.

---

## 12. TAHAPAN PENGERJAAN

Kerjakan proyek secara bertahap.

### PHASE 1 — Setup
- Periksa lingkungan PHP 8.2.
- Konfigurasi koneksi database.
- Buat struktur folder.
- Buat routing.
- Buat helper.
- Buat layout utama.

### PHASE 2 — Authentication
- Login.
- Logout.
- Session.
- Middleware.
- Role access.
- Proteksi halaman.

### PHASE 3 — Master Data
- Manajemen pengguna.
- Manajemen kategori.
- Manajemen barang.
- Barcode.

### PHASE 4 — Transaction
- Pengajuan peminjaman.
- Persetujuan peminjaman.
- Penolakan peminjaman.
- Pengembalian.
- Perhitungan denda.

### PHASE 5 — Dashboard
- Dashboard admin.
- Dashboard petugas.
- Dashboard peminjam.
- Statistik.
- Grafik.

### PHASE 6 — Reporting
- Laporan peminjaman.
- Laporan pengembalian.
- Laporan inventaris.
- Laporan keterlambatan.
- Cetak laporan.

### PHASE 7 — Testing
- Testing autentikasi.
- Testing role.
- Testing CRUD.
- Testing barcode.
- Testing transaksi.
- Testing stok.
- Testing denda.
- Testing keamanan.
- Testing responsivitas.

### PHASE 8 — Documentation
- README.md.
- Panduan instalasi.
- Panduan penggunaan.
- Dokumentasi struktur folder.
- Dokumentasi database.

---

## 13. ATURAN PENTING UNTUK AI AGENT

1. Sebelum membuat kode, periksa struktur proyek yang sudah tersedia.
2. Periksa database dan sesuaikan query dengan struktur tabel yang sebenarnya.
3. Jangan mengarang nama tabel atau kolom.
4. Jangan menghapus database atau data yang sudah ada.
5. Jangan menjalankan DROP DATABASE atau DROP TABLE.
6. Jangan membuat ulang function, procedure, trigger, dan view yang sudah tersedia.
7. Jangan mengubah struktur database tanpa persetujuan.
8. Pastikan seluruh file saling terhubung.
9. Pastikan seluruh route dapat diakses sesuai hak pengguna.
10. Pastikan seluruh query menggunakan PDO prepared statements.
11. Jangan membuat tombol yang tidak memiliki fungsi.
12. Jangan menggunakan data dummy untuk menggantikan data database pada aplikasi final.
13. Jangan mengabaikan error.
14. Setelah menyelesaikan setiap phase, lakukan pengujian.
15. Perbaiki error sebelum melanjutkan ke phase berikutnya.
16. Jangan menganggap fitur selesai sebelum benar-benar diuji.

---

## 14. TARGET AKHIR

Hasil akhir harus berupa aplikasi peminjaman alat dan barang yang:

- Berjalan menggunakan XAMPP.
- Menggunakan PHP Native 8.2.
- Menggunakan database MySQL `db_peminjaman_barang`.
- Memiliki autentikasi tiga role.
- Memiliki manajemen inventaris.
- Mendukung barcode.
- Memiliki transaksi peminjaman.
- Memiliki persetujuan dan penolakan.
- Memiliki transaksi pengembalian.
- Menghitung denda otomatis.
- Memiliki dashboard statistik.
- Memiliki laporan.
- Memiliki log aktivitas.
- Memiliki UI responsif.
- Aman dan mudah dikembangkan.
- Tidak menggunakan framework backend maupun frontend.

**PRIORITAS UTAMA:**
Fungsionalitas, keamanan, konsistensi transaksi database, integrasi seluruh fitur, dan kualitas UI/UX.

Jangan hanya membuat tampilan. Bangun aplikasi yang benar-benar berfungsi dan terhubung dengan database.
