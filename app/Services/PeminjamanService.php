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

    /**
     * Ajukan lebih dari satu barang sekaligus dalam satu transaksi (maksimal 3 barang aktif per peminjam).
     *
     * @param array<int, array{id_barang:int, jumlah:int}> $items
     * @return array<int, int>
     */
    public function createBatch(int $userId, array $items, array $data): array
    {
        if (count($items) < 1) {
            throw new DomainException('Pilih minimal 1 barang untuk diajukan.');
        }
        if (count($items) > 3) {
            throw new DomainException('Maksimal 3 barang dapat dipinjam sekaligus.');
        }

        $db = Database::connection();

        $userStmt = $db->prepare("SELECT id_user FROM users WHERE id_user = ? AND status = 'aktif' LIMIT 1");
        $userStmt->execute([$userId]);
        if (!$userStmt->fetchColumn()) {
            throw new DomainException('Pengguna tidak ditemukan atau tidak aktif.');
        }

        $activeStmt = $db->prepare('SELECT fn_pinjam_aktif(?)');
        $activeStmt->execute([$userId]);
        $activeCount = (int)$activeStmt->fetchColumn();
        $remaining = max(0, 3 - $activeCount);
        if ($activeCount + count($items) > 3) {
            throw new DomainException(
                "Maksimal 3 peminjaman aktif per peminjam. Anda saat ini memiliki {$activeCount} peminjaman aktif (sisa kuota: {$remaining} barang)."
            );
        }

        $seen = [];
        $barangStmt = $db->prepare('SELECT nama_barang, stok FROM barang WHERE id_barang = ? LIMIT 1');
        foreach ($items as $item) {
            $bid = (int)($item['id_barang'] ?? 0);
            $qty = (int)($item['jumlah'] ?? 0);
            if ($bid < 1 || $qty < 1) {
                throw new DomainException('Data barang dan jumlah harus valid (minimal 1).');
            }
            if (isset($seen[$bid])) {
                throw new DomainException('Barang yang sama tidak boleh dipilih dua kali dalam satu pengajuan.');
            }
            $seen[$bid] = true;

            $barangStmt->execute([$bid]);
            $barang = $barangStmt->fetch();
            if (!$barang) {
                throw new DomainException('Salah satu barang tidak ditemukan.');
            }
            if ((int)$barang['stok'] < $qty) {
                throw new DomainException("Stok {$barang['nama_barang']} tidak mencukupi (tersedia {$barang['stok']} unit).");
            }
        }

        $note = isset($data['catatan']) && trim((string)$data['catatan']) !== '' ? trim((string)$data['catatan']) : null;
        $ids = [];

        $db->beginTransaction();
        try {
            $spStmt = $db->prepare('CALL sp_ajukan_peminjaman(?, ?, ?, ?, ?)');
            $updNoteStmt = $db->prepare('UPDATE peminjaman SET catatan = ? WHERE id_peminjaman = ?');

            foreach ($items as $item) {
                $spStmt->execute([
                    $userId,
                    (int)$item['id_barang'],
                    (int)$item['jumlah'],
                    $data['tgl_pinjam'],
                    $data['tgl_kembali_rencana'],
                ]);
                $row = $spStmt->fetch();
                $spStmt->closeCursor();

                $newId = (int)($row['id_peminjaman_baru'] ?? 0);
                if ($newId > 0 && $note !== null) {
                    $updNoteStmt->execute([$note, $newId]);
                }
                $ids[] = $newId;
            }
            $db->commit();
        } catch (PDOException $e) {
            if ($db->inTransaction()) {
                $db->rollBack();
            }
            if ($e->getCode() === '45000') {
                throw new DomainException('Maksimal 3 peminjaman aktif untuk satu peminjam.');
            }
            throw $e;
        } catch (\Throwable $e) {
            if ($db->inTransaction()) {
                $db->rollBack();
            }
            throw $e;
        }

        return $ids;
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

    public function reject(int $id, int $staffId, ?string $note = null): void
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
