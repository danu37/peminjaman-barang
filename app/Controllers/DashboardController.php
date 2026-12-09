<?php
namespace App\Controllers;

use App\Core\Database;
use App\Core\Response;

final class DashboardController extends BaseController
{
    public function index(array $p, array $user): never
    {
        $db = Database::connection();
        $role = (string)$user['role'];

        if ($role === 'peminjam') {
            $uid = (int)$user['id_user'];

            $aktifStmt = $db->prepare('SELECT fn_pinjam_aktif(?)');
            $aktifStmt->execute([$uid]);
            $aktif = (int)$aktifStmt->fetchColumn();

            $countsStmt = $db->prepare(
                "SELECT
                    COUNT(*) AS total_pengajuan,
                    COALESCE(SUM(status = 'menunggu'), 0) AS menunggu,
                    COALESCE(SUM(status = 'disetujui'), 0) AS disetujui,
                    COALESCE(SUM(status = 'ditolak'), 0) AS ditolak,
                    COALESCE(SUM(status = 'dikembalikan'), 0) AS dikembalikan,
                    COALESCE(SUM(CASE WHEN status = 'disetujui' THEN jumlah ELSE 0 END), 0) AS barang_dipinjam,
                    COALESCE(SUM(CASE WHEN status = 'disetujui' AND tgl_kembali_rencana < CURDATE() THEN 1 ELSE 0 END), 0) AS terlambat_aktif
                 FROM peminjaman WHERE id_user = ?"
            );
            $countsStmt->execute([$uid]);
            $c = $countsStmt->fetch() ?: [];

            $dendaStmt = $db->prepare(
                'SELECT COALESCE(SUM(pg.denda), 0)
                 FROM pengembalian pg
                 JOIN peminjaman p ON p.id_peminjaman = pg.id_peminjaman
                 WHERE p.id_user = ?'
            );
            $dendaStmt->execute([$uid]);

            $activeLoansStmt = $db->prepare(
                "SELECT
                    p.id_peminjaman, b.nama_barang, b.kode_barang, p.jumlah,
                    p.tgl_pinjam, p.tgl_kembali_rencana,
                    GREATEST(DATEDIFF(CURDATE(), p.tgl_kembali_rencana), 0) AS hari_terlambat,
                    (GREATEST(DATEDIFF(CURDATE(), p.tgl_kembali_rencana), 0) * p.jumlah * 2000) AS estimasi_denda
                 FROM peminjaman p
                 JOIN barang b ON b.id_barang = p.id_barang
                 WHERE p.id_user = ? AND p.status = 'disetujui'
                 ORDER BY p.tgl_kembali_rencana ASC"
            );
            $activeLoansStmt->execute([$uid]);

            $recentStmt = $db->prepare(
                'SELECT
                    p.id_peminjaman, p.status, p.jumlah, p.tgl_pinjam, p.tgl_kembali_rencana,
                    p.catatan, u.nama_lengkap, b.nama_barang,
                    pg.tgl_kembali, pg.hari_terlambat, pg.denda
                 FROM peminjaman p
                 JOIN users u ON u.id_user = p.id_user
                 JOIN barang b ON b.id_barang = p.id_barang
                 LEFT JOIN pengembalian pg ON pg.id_peminjaman = p.id_peminjaman
                 WHERE p.id_user = ?
                 ORDER BY p.id_peminjaman DESC LIMIT 8'
            );
            $recentStmt->execute([$uid]);

            Response::success([
                'statistics' => [
                    'total_pengajuan' => (int)($c['total_pengajuan'] ?? 0),
                    'pinjam_aktif' => $aktif,
                    'maks_pinjam_aktif' => 3,
                    'menunggu' => (int)($c['menunggu'] ?? 0),
                    'disetujui' => (int)($c['disetujui'] ?? 0),
                    'ditolak' => (int)($c['ditolak'] ?? 0),
                    'dikembalikan' => (int)($c['dikembalikan'] ?? 0),
                    'barang_dipinjam' => (int)($c['barang_dipinjam'] ?? 0),
                    'terlambat_aktif' => (int)($c['terlambat_aktif'] ?? 0),
                    'total_denda' => (float)$dendaStmt->fetchColumn(),
                ],
                'active_loans' => $activeLoansStmt->fetchAll(),
                'recent_peminjaman' => $recentStmt->fetchAll(),
            ]);
        }

        // Query agregat efisien untuk Admin & Petugas
        $loanAgg = $db->query(
            "SELECT
                COALESCE(SUM(status = 'menunggu'), 0) AS menunggu,
                COALESCE(SUM(status = 'disetujui'), 0) AS disetujui,
                COALESCE(SUM(status = 'ditolak'), 0) AS ditolak,
                COALESCE(SUM(status = 'dikembalikan'), 0) AS dikembalikan,
                COALESCE(SUM(CASE WHEN status = 'disetujui' THEN jumlah ELSE 0 END), 0) AS barang_dipinjam,
                COALESCE(SUM(CASE WHEN status = 'disetujui' AND tgl_kembali_rencana < CURDATE() THEN 1 ELSE 0 END), 0) AS terlambat
             FROM peminjaman"
        )->fetch() ?: [];

        $barangAgg = $db->query(
            'SELECT COUNT(*) AS total_barang, COALESCE(SUM(stok), 0) AS stok_tersedia FROM barang'
        )->fetch() ?: [];

        $pengembalianAgg = $db->query(
            'SELECT COUNT(*) AS total_pengembalian, COALESCE(SUM(denda), 0) AS total_denda FROM pengembalian'
        )->fetch() ?: [];

        $recentLoans = $db->query(
            'SELECT p.id_peminjaman, p.status, p.jumlah, p.tgl_pinjam, p.tgl_kembali_rencana, u.nama_lengkap, b.nama_barang
             FROM peminjaman p
             JOIN users u ON u.id_user = p.id_user
             JOIN barang b ON b.id_barang = p.id_barang
             ORDER BY p.id_peminjaman DESC LIMIT 8'
        )->fetchAll();

        if ($role === 'petugas') {
            $uid = (int)$user['id_user'];
            $aktStmt = $db->prepare(
                "SELECT l.id_log, COALESCE(u.nama_lengkap, 'Sistem') AS nama_lengkap, l.aktivitas, l.keterangan, l.waktu
                 FROM log_aktivitas l
                 LEFT JOIN users u ON u.id_user = l.id_user
                 WHERE l.id_user = ? OR l.aktivitas LIKE 'STATUS%' OR l.aktivitas = 'PENGAJUAN PEMINJAMAN'
                 ORDER BY l.waktu DESC, l.id_log DESC LIMIT 8"
            );
            $aktStmt->execute([$uid]);

            Response::success([
                'statistics' => [
                    'total_barang' => (int)($barangAgg['total_barang'] ?? 0),
                    'stok_tersedia' => (int)($barangAgg['stok_tersedia'] ?? 0),
                    'menunggu' => (int)($loanAgg['menunggu'] ?? 0),
                    'disetujui' => (int)($loanAgg['disetujui'] ?? 0),
                    'ditolak' => (int)($loanAgg['ditolak'] ?? 0),
                    'dikembalikan' => (int)($loanAgg['dikembalikan'] ?? 0),
                    'perlu_dikembalikan' => (int)($loanAgg['disetujui'] ?? 0),
                    'terlambat' => (int)($loanAgg['terlambat'] ?? 0),
                    'total_pengembalian' => (int)($pengembalianAgg['total_pengembalian'] ?? 0),
                ],
                'recent_peminjaman' => $recentLoans,
                'recent_aktivitas' => $aktStmt->fetchAll(),
            ]);
        }

        // Admin Dashboard — statistik lengkap + grafik periode & status + aktivitas terbaru
        $periodRows = $db->query(
            'SELECT tgl_pinjam AS label, COUNT(*) AS total
             FROM peminjaman
             GROUP BY tgl_pinjam
             ORDER BY tgl_pinjam DESC LIMIT 10'
        )->fetchAll();
        $periodRows = array_reverse($periodRows);

        $recentLogs = $db->query(
            "SELECT l.id_log, COALESCE(u.nama_lengkap, 'Sistem') AS nama_lengkap, l.aktivitas, l.keterangan, l.waktu
             FROM log_aktivitas l
             LEFT JOIN users u ON u.id_user = l.id_user
             ORDER BY l.waktu DESC, l.id_log DESC LIMIT 8"
        )->fetchAll();

        $stats = [
            'total_pengguna' => (int)$db->query('SELECT COUNT(*) FROM users')->fetchColumn(),
            'total_barang' => (int)($barangAgg['total_barang'] ?? 0),
            'total_kategori' => (int)$db->query('SELECT COUNT(*) FROM kategori')->fetchColumn(),
            'stok_tersedia' => (int)($barangAgg['stok_tersedia'] ?? 0),
            'menunggu' => (int)($loanAgg['menunggu'] ?? 0),
            'disetujui' => (int)($loanAgg['disetujui'] ?? 0),
            'ditolak' => (int)($loanAgg['ditolak'] ?? 0),
            'dikembalikan' => (int)($loanAgg['dikembalikan'] ?? 0),
            'barang_dipinjam' => (int)($loanAgg['barang_dipinjam'] ?? 0),
            'total_pengembalian' => (int)($pengembalianAgg['total_pengembalian'] ?? 0),
            'total_denda' => (float)($pengembalianAgg['total_denda'] ?? 0),
        ];

        Response::success([
            'statistics' => $stats,
            'charts' => [
                'periode' => $periodRows,
                'status' => [
                    'menunggu' => $stats['menunggu'],
                    'disetujui' => $stats['disetujui'],
                    'ditolak' => $stats['ditolak'],
                    'dikembalikan' => $stats['dikembalikan'],
                ],
            ],
            'recent_peminjaman' => $recentLoans,
            'recent_aktivitas' => $recentLogs,
        ]);
    }
}
