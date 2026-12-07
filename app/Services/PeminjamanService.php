<?php
namespace App\Services;

use App\Core\Database;
use DomainException;
use PDOException;

final class PeminjamanService
{
    public function create(int $userId, array $data): int
    {
        $db = Database::connection();

        $userStmt = $db->prepare("SELECT id_user FROM users WHERE id_user = ? AND status = 'aktif' LIMIT 1");
        $userStmt->execute([$userId]);
        if (!$userStmt->fetchColumn()) {
            throw new DomainException('Pengguna tidak ditemukan atau tidak aktif.');
        }

        $barangStmt = $db->prepare('SELECT stok FROM barang WHERE id_barang = ? LIMIT 1');
        $barangStmt->execute([(int)$data['id_barang']]);
        $stock = $barangStmt->fetchColumn();
        if ($stock === false) {
            throw new DomainException('Barang tidak ditemukan.');
        }
        if ((int)$stock < (int)$data['jumlah']) {
            throw new DomainException('Stok barang tidak mencukupi.');
        }

        try {
            $stmt = $db->prepare('CALL sp_ajukan_peminjaman(?, ?, ?, ?, ?)');
            $stmt->execute([
                $userId,
                (int)$data['id_barang'],
                (int)$data['jumlah'],
                $data['tgl_pinjam'],
                $data['tgl_kembali_rencana'],
            ]);
            $row = $stmt->fetch();
            $stmt->closeCursor();
        } catch (PDOException $e) {
            if ($e->getCode() === '45000') {
                throw new DomainException('Maksimal 3 peminjaman aktif untuk satu peminjam.');
            }
            throw $e;
        }

        $id = (int)($row['id_peminjaman_baru'] ?? 0);
        if ($id > 0 && isset($data['catatan']) && trim((string)$data['catatan']) !== '') {
            $upd = $db->prepare('UPDATE peminjaman SET catatan = ? WHERE id_peminjaman = ?');
            $upd->execute([trim((string)$data['catatan']), $id]);
        }

        return $id;
    }

    public function approve(int $id, int $staffId): void
    {
        $db = Database::connection();
        $stmt = $db->prepare('CALL sp_setujui_peminjaman(?, ?)');
        $stmt->execute([$id, $staffId]);
        $row = $stmt->fetch();
        $stmt->closeCursor();

        $msg = (string)($row['pesan'] ?? '');
        if (str_starts_with($msg, 'GAGAL:')) {
            throw new DomainException(trim(substr($msg, 6)));
        }
    }

    public function reject(int $id, int $staffId, string $note): void
    {
        $db = Database::connection();
        $stmt = $db->prepare('CALL sp_tolak_peminjaman(?, ?, ?)');
        $stmt->execute([$id, $staffId, $note]);
        $row = $stmt->fetch();
        $stmt->closeCursor();

        $msg = (string)($row['pesan'] ?? '');
        if (str_starts_with($msg, 'GAGAL:')) {
            throw new DomainException(trim(substr($msg, 6)));
        }
    }
}
