<?php
namespace App\Services;

use App\Core\Database;
use DomainException;

final class PengembalianService
{
    public function process(int $loanId, int $staffId, array $data): array
    {
        $db = Database::connection();
        $check = $db->prepare('SELECT id_peminjaman, tgl_pinjam, status FROM peminjaman WHERE id_peminjaman = ? LIMIT 1');
        $check->execute([$loanId]);
        $loan = $check->fetch();
        if (!$loan) {
            throw new DomainException('Data peminjaman tidak ditemukan.');
        }
        if ($loan['status'] !== 'disetujui') {
            throw new DomainException('Peminjaman belum disetujui atau sudah dikembalikan.');
        }
        if ($data['tgl_kembali'] < $loan['tgl_pinjam']) {
            throw new DomainException('Tanggal pengembalian tidak boleh lebih awal dari tanggal pinjam.');
        }

        // Stored procedure sp_proses_pengembalian menghitung denda via fn_hitung_denda()
        // dan trigger trg_pengembalian_ai mengembalikan stok serta mengubah status.
        $stmt = $db->prepare('CALL sp_proses_pengembalian(?, ?, ?, ?)');
        $stmt->execute([
            $loanId,
            $staffId,
            $data['tgl_kembali'],
            $data['kondisi_kembali'],
        ]);
        $row = $stmt->fetch();
        $stmt->closeCursor();

        $msg = (string)($row['pesan'] ?? '');
        if (str_starts_with($msg, 'GAGAL:')) {
            throw new DomainException(trim(substr($msg, 6)));
        }

        if (isset($data['catatan']) && trim((string)$data['catatan']) !== '') {
            $upd = $db->prepare('UPDATE pengembalian SET catatan = ? WHERE id_peminjaman = ?');
            $upd->execute([trim((string)$data['catatan']), $loanId]);
        }

        return [
            'hari_terlambat' => (int)($row['hari_terlambat'] ?? 0),
            'denda' => number_format((float)($row['denda'] ?? 0), 2, '.', ''),
        ];
    }
}
