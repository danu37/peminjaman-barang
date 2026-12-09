<?php
namespace App\Controllers;

use App\Core\Database;
use App\Core\Response;

final class LaporanController extends BaseController
{
    private function paginate(string $sql, string $countSql, array $params = []): array
    {
        $db = Database::connection();
        $page = max(1, (int)($_GET['page'] ?? 1));
        $limit = 25;
        $offset = ($page - 1) * $limit;

        $c = $db->prepare($countSql);
        $c->execute($params);
        $total = (int)$c->fetchColumn();

        $s = $db->prepare($sql . ' LIMIT ? OFFSET ?');
        foreach ($params as $i => $v) {
            $s->bindValue($i + 1, $v);
        }
        $s->bindValue(count($params) + 1, $limit, \PDO::PARAM_INT);
        $s->bindValue(count($params) + 2, $offset, \PDO::PARAM_INT);
        $s->execute();

        return ['items' => $s->fetchAll(), 'pagination' => ['page' => $page, 'per_page' => $limit, 'total' => $total]];
    }

    private function peminjamOptions(): array
    {
        return Database::connection()
            ->query("SELECT nama_lengkap FROM users WHERE role = 'peminjam' ORDER BY nama_lengkap")
            ->fetchAll(\PDO::FETCH_COLUMN);
    }

    private static function validDate(?string $d): ?string
    {
        if (!$d) return null;
        $dt = \DateTime::createFromFormat('!Y-m-d', $d);
        return $dt && $dt->format('Y-m-d') === $d ? $d : null;
    }

    public function peminjaman(): never
    {
        $where = [];
        $params = [];

        if ($start = self::validDate($_GET['start_date'] ?? null)) {
            $where[] = 'tgl_pinjam >= ?';
            $params[] = $start;
        }
        if ($end = self::validDate($_GET['end_date'] ?? null)) {
            $where[] = 'tgl_pinjam <= ?';
            $params[] = $end;
        }
        if (!empty($_GET['status']) && in_array($_GET['status'], ['menunggu', 'disetujui', 'ditolak', 'dikembalikan'], true)) {
            $where[] = 'status = ?';
            $params[] = $_GET['status'];
        }
        if (!empty($_GET['peminjam'])) {
            $where[] = 'peminjam = ?';
            $params[] = trim((string)$_GET['peminjam']);
        }
        if (!empty($_GET['q'])) {
            $q = '%' . trim((string)$_GET['q']) . '%';
            $where[] = '(peminjam LIKE ? OR nama_barang LIKE ? OR nama_kategori LIKE ?)';
            $params[] = $q;
            $params[] = $q;
            $params[] = $q;
        }

        $w = $where ? ' WHERE ' . implode(' AND ', $where) : '';
        $data = $this->paginate(
            'SELECT * FROM v_laporan_peminjaman' . $w . ' ORDER BY id_peminjaman DESC',
            'SELECT COUNT(*) FROM v_laporan_peminjaman' . $w,
            $params
        );

        $sumStmt = Database::connection()->prepare(
            'SELECT COUNT(*) AS total_transaksi, COALESCE(SUM(jumlah), 0) AS total_unit, COALESCE(SUM(COALESCE(denda, 0)), 0) AS total_denda FROM v_laporan_peminjaman' . $w
        );
        $sumStmt->execute($params);
        $sum = $sumStmt->fetch() ?: [];

        $data['summary'] = [
            'total_transaksi' => (int)($sum['total_transaksi'] ?? 0),
            'total_unit' => (int)($sum['total_unit'] ?? 0),
            'total_denda' => (float)($sum['total_denda'] ?? 0),
        ];
        $data['peminjam_options'] = $this->peminjamOptions();
        Response::success($data);
    }

    public function inventaris(): never
    {
        $where = [];
        $params = [];

        if (!empty($_GET['q'])) {
            $q = '%' . trim((string)$_GET['q']) . '%';
            $where[] = '(kode_barang LIKE ? OR barcode LIKE ? OR nama_barang LIKE ? OR nama_kategori LIKE ?)';
            $params[] = $q;
            $params[] = $q;
            $params[] = $q;
            $params[] = $q;
        }
        if (!empty($_GET['kondisi']) && in_array($_GET['kondisi'], ['baik', 'rusak ringan', 'rusak berat'], true)) {
            $where[] = 'kondisi = ?';
            $params[] = $_GET['kondisi'];
        }

        $w = $where ? ' WHERE ' . implode(' AND ', $where) : '';
        $data = $this->paginate(
            'SELECT * FROM v_inventaris_barang' . $w . ' ORDER BY nama_barang',
            'SELECT COUNT(*) FROM v_inventaris_barang' . $w,
            $params
        );

        $sumStmt = Database::connection()->prepare(
            'SELECT COUNT(*) AS total_jenis, COALESCE(SUM(stok_tersedia), 0) AS total_tersedia, COALESCE(SUM(sedang_dipinjam), 0) AS total_dipinjam, COALESCE(SUM(total_aset), 0) AS total_aset FROM v_inventaris_barang' . $w
        );
        $sumStmt->execute($params);
        $sum = $sumStmt->fetch() ?: [];

        $data['summary'] = [
            'total_jenis' => (int)($sum['total_jenis'] ?? 0),
            'total_tersedia' => (int)($sum['total_tersedia'] ?? 0),
            'total_dipinjam' => (int)($sum['total_dipinjam'] ?? 0),
            'total_aset' => (int)($sum['total_aset'] ?? 0),
        ];
        Response::success($data);
    }

    public function pengembalian(): never
    {
        $where = [];
        $params = [];

        if ($start = self::validDate($_GET['start_date'] ?? null)) {
            $where[] = 'pg.tgl_kembali >= ?';
            $params[] = $start;
        }
        if ($end = self::validDate($_GET['end_date'] ?? null)) {
            $where[] = 'pg.tgl_kembali <= ?';
            $params[] = $end;
        }
        if (!empty($_GET['peminjam'])) {
            $where[] = 'u.nama_lengkap = ?';
            $params[] = trim((string)$_GET['peminjam']);
        }
        if (!empty($_GET['q'])) {
            $q = '%' . trim((string)$_GET['q']) . '%';
            $where[] = '(u.nama_lengkap LIKE ? OR b.nama_barang LIKE ?)';
            $params[] = $q;
            $params[] = $q;
        }

        $from = ' FROM pengembalian pg
                  JOIN peminjaman p ON p.id_peminjaman = pg.id_peminjaman
                  JOIN users u ON u.id_user = p.id_user
                  JOIN barang b ON b.id_barang = p.id_barang
                  JOIN users pet ON pet.id_user = pg.id_petugas';
        $w = $where ? ' WHERE ' . implode(' AND ', $where) : '';

        $data = $this->paginate(
            'SELECT pg.id_pengembalian, pg.id_peminjaman, u.nama_lengkap AS peminjam, b.nama_barang, p.jumlah, pg.tgl_kembali, pg.kondisi_kembali, pg.hari_terlambat, pg.denda, pet.nama_lengkap AS petugas' . $from . $w . ' ORDER BY pg.id_pengembalian DESC',
            'SELECT COUNT(*)' . $from . $w,
            $params
        );

        $sumStmt = Database::connection()->prepare(
            'SELECT COUNT(*) AS total_pengembalian, COALESCE(SUM(pg.hari_terlambat > 0), 0) AS total_terlambat, COALESCE(SUM(pg.denda), 0) AS total_denda' . $from . $w
        );
        $sumStmt->execute($params);
        $sum = $sumStmt->fetch() ?: [];

        $data['summary'] = [
            'total_pengembalian' => (int)($sum['total_pengembalian'] ?? 0),
            'total_terlambat' => (int)($sum['total_terlambat'] ?? 0),
            'total_denda' => (float)($sum['total_denda'] ?? 0),
        ];
        $data['peminjam_options'] = $this->peminjamOptions();
        Response::success($data);
    }

    public function terlambat(): never
    {
        $where = ["p.status = 'disetujui'", 'p.tgl_kembali_rencana < CURDATE()'];
        $params = [];

        if ($start = self::validDate($_GET['start_date'] ?? null)) {
            $where[] = 'p.tgl_kembali_rencana >= ?';
            $params[] = $start;
        }
        if ($end = self::validDate($_GET['end_date'] ?? null)) {
            $where[] = 'p.tgl_kembali_rencana <= ?';
            $params[] = $end;
        }
        if (!empty($_GET['peminjam'])) {
            $where[] = 'u.nama_lengkap = ?';
            $params[] = trim((string)$_GET['peminjam']);
        }
        if (!empty($_GET['q'])) {
            $q = '%' . trim((string)$_GET['q']) . '%';
            $where[] = '(u.nama_lengkap LIKE ? OR b.nama_barang LIKE ?)';
            $params[] = $q;
            $params[] = $q;
        }
        $w = ' WHERE ' . implode(' AND ', $where);
        $from = ' FROM peminjaman p JOIN users u ON u.id_user=p.id_user JOIN barang b ON b.id_barang=p.id_barang';

        $data = $this->paginate(
            'SELECT p.id_peminjaman,u.nama_lengkap peminjam,b.nama_barang,p.jumlah,p.tgl_kembali_rencana,DATEDIFF(CURDATE(),p.tgl_kembali_rencana) hari_terlambat,(DATEDIFF(CURDATE(),p.tgl_kembali_rencana)*p.jumlah*2000) estimasi_denda' . $from . $w . ' ORDER BY p.tgl_kembali_rencana',
            'SELECT COUNT(*)' . $from . $w,
            $params
        );

        $sumStmt = Database::connection()->prepare(
            'SELECT COUNT(*) AS total_terlambat, COALESCE(SUM(DATEDIFF(CURDATE(),p.tgl_kembali_rencana)*p.jumlah*2000), 0) AS total_estimasi_denda' . $from . $w
        );
        $sumStmt->execute($params);
        $sum = $sumStmt->fetch() ?: [];

        $data['summary'] = [
            'total_terlambat' => (int)($sum['total_terlambat'] ?? 0),
            'total_estimasi_denda' => (float)($sum['total_estimasi_denda'] ?? 0),
        ];
        $data['peminjam_options'] = $this->peminjamOptions();
        Response::success($data);
    }

    public function denda(): never
    {
        $where = ['COALESCE(denda, 0) > 0'];
        $params = [];

        if ($start = self::validDate($_GET['start_date'] ?? null)) {
            $where[] = 'tgl_kembali >= ?';
            $params[] = $start;
        }
        if ($end = self::validDate($_GET['end_date'] ?? null)) {
            $where[] = 'tgl_kembali <= ?';
            $params[] = $end;
        }
        if (!empty($_GET['peminjam'])) {
            $where[] = 'peminjam = ?';
            $params[] = trim((string)$_GET['peminjam']);
        }
        if (!empty($_GET['q'])) {
            $q = '%' . trim((string)$_GET['q']) . '%';
            $where[] = '(peminjam LIKE ? OR nama_barang LIKE ? OR nama_kategori LIKE ?)';
            $params[] = $q;
            $params[] = $q;
            $params[] = $q;
        }

        $w = ' WHERE ' . implode(' AND ', $where);
        $data = $this->paginate(
            'SELECT id_peminjaman, peminjam, nama_barang, nama_kategori, jumlah, tgl_kembali_rencana, tgl_kembali, denda, status FROM v_laporan_peminjaman' . $w . ' ORDER BY tgl_kembali DESC, id_peminjaman DESC',
            'SELECT COUNT(*) FROM v_laporan_peminjaman' . $w,
            $params
        );

        $sumStmt = Database::connection()->prepare(
            'SELECT COUNT(*) AS total_transaksi_denda, COALESCE(SUM(jumlah), 0) AS total_unit, COALESCE(SUM(denda), 0) AS total_denda FROM v_laporan_peminjaman' . $w
        );
        $sumStmt->execute($params);
        $sum = $sumStmt->fetch() ?: [];

        $data['summary'] = [
            'total_transaksi_denda' => (int)($sum['total_transaksi_denda'] ?? 0),
            'total_unit' => (int)($sum['total_unit'] ?? 0),
            'total_denda' => (float)($sum['total_denda'] ?? 0),
        ];
        $data['peminjam_options'] = $this->peminjamOptions();
        Response::success($data);
    }

    public function aktivitas(): never
    {
        $where = [];
        $params = [];

        if ($start = self::validDate($_GET['start_date'] ?? null)) {
            $where[] = 'DATE(l.waktu) >= ?';
            $params[] = $start;
        }
        if ($end = self::validDate($_GET['end_date'] ?? null)) {
            $where[] = 'DATE(l.waktu) <= ?';
            $params[] = $end;
        }
        if (!empty($_GET['q'])) {
            $q = '%' . trim((string)$_GET['q']) . '%';
            $where[] = '(l.aktivitas LIKE ? OR l.keterangan LIKE ? OR u.nama_lengkap LIKE ?)';
            $params[] = $q;
            $params[] = $q;
            $params[] = $q;
        }

        $from = ' FROM log_aktivitas l LEFT JOIN users u ON u.id_user=l.id_user';
        $w = $where ? ' WHERE ' . implode(' AND ', $where) : '';
        $data = $this->paginate(
            'SELECT l.id_log, COALESCE(u.nama_lengkap, "Sistem") AS nama_lengkap, l.aktivitas, l.keterangan, l.waktu' . $from . $w . ' ORDER BY l.waktu DESC, l.id_log DESC',
            'SELECT COUNT(*)' . $from . $w,
            $params
        );
        $data['summary'] = [
            'total_log' => (int)($data['pagination']['total'] ?? 0),
        ];
        Response::success($data);
    }
}
