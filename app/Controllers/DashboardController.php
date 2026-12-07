<?php
namespace App\Controllers;

use App\Core\Database;
use App\Core\Response;

final class DashboardController extends BaseController
{
    public function index(array $p, array $user): never
    {
        $db = Database::connection();

        if ($user['role'] === 'peminjam') {
            $uid = (int)$user['id_user'];

            $aktifStmt = $db->prepare('SELECT fn_pinjam_aktif(?)');
            $aktifStmt->execute([$uid]);
            $aktif = (int)$aktifStmt->fetchColumn();

            $countsStmt = $db->prepare(
                "SELECT
                    SUM(status = 'menunggu') AS menunggu,
                    SUM(status = 'disetujui') AS disetujui,
                    SUM(status = 'ditolak') AS ditolak,
                    SUM(status = 'dikembalikan') AS dikembalikan
                 FROM peminjaman WHERE id_user = ?"
            );
            $countsStmt->execute([$uid]);
            $c = $countsStmt->fetch() ?: [];

            $dendaStmt = $db->prepare(
                'SELECT COALESCE(SUM(pg.denda), 0) FROM pengembalian pg JOIN peminjaman p ON p.id_peminjaman = pg.id_peminjaman WHERE p.id_user = ?'
            );
            $dendaStmt->execute([$uid]);

            $stats = [
                'pinjam_aktif' => $aktif,
                'maks_pinjam_aktif' => 3,
                'menunggu' => (int)($c['menunggu'] ?? 0),
                'disetujui' => (int)($c['disetujui'] ?? 0),
                'ditolak' => (int)($c['ditolak'] ?? 0),
                'dikembalikan' => (int)($c['dikembalikan'] ?? 0),
                'total_denda' => (float)$dendaStmt->fetchColumn(),
                'total_barang' => (int)$db->query('SELECT COUNT(*) FROM barang')->fetchColumn(),
                'stok_tersedia' => (int)$db->query('SELECT COALESCE(SUM(stok), 0) FROM barang')->fetchColumn(),
            ];

            $recentStmt = $db->prepare(
                'SELECT p.id_peminjaman, p.status, p.jumlah, p.tgl_pinjam, p.tgl_kembali_rencana, u.nama_lengkap, b.nama_barang
                 FROM peminjaman p
                 JOIN users u ON u.id_user = p.id_user
                 JOIN barang b ON b.id_barang = p.id_barang
                 WHERE p.id_user = ?
                 ORDER BY p.id_peminjaman DESC LIMIT 8'
            );
            $recentStmt->execute([$uid]);

            Response::success(['statistics' => $stats, 'recent_peminjaman' => $recentStmt->fetchAll()]);
        }

        $stats = [
            'total_pengguna' => (int)$db->query('SELECT COUNT(*) FROM users')->fetchColumn(),
            'total_barang' => (int)$db->query('SELECT COUNT(*) FROM barang')->fetchColumn(),
            'stok_tersedia' => (int)$db->query('SELECT COALESCE(SUM(stok),0) FROM barang')->fetchColumn(),
            'total_kategori' => (int)$db->query('SELECT COUNT(*) FROM kategori')->fetchColumn(),
            'menunggu' => (int)$db->query("SELECT COUNT(*) FROM peminjaman WHERE status='menunggu'")->fetchColumn(),
            'disetujui' => (int)$db->query("SELECT COUNT(*) FROM peminjaman WHERE status='disetujui'")->fetchColumn(),
            'ditolak' => (int)$db->query("SELECT COUNT(*) FROM peminjaman WHERE status='ditolak'")->fetchColumn(),
            'dikembalikan' => (int)$db->query("SELECT COUNT(*) FROM peminjaman WHERE status='dikembalikan'")->fetchColumn(),
            'total_denda' => (float)$db->query('SELECT COALESCE(SUM(denda),0) FROM pengembalian')->fetchColumn(),
        ];
        $recent = $db->query(
            'SELECT p.id_peminjaman,p.status,p.tgl_pinjam,u.nama_lengkap,b.nama_barang
             FROM peminjaman p
             JOIN users u ON u.id_user=p.id_user
             JOIN barang b ON b.id_barang=p.id_barang
             ORDER BY p.id_peminjaman DESC LIMIT 8'
        )->fetchAll();

        Response::success(['statistics' => $stats, 'recent_peminjaman' => $recent]);
    }
}
