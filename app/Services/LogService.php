<?php
namespace App\Services;

use App\Core\Database;

final class LogService
{
    public static function record(?int $userId, string $aktivitas, string $keterangan): void
    {
        try {
            $stmt = Database::connection()->prepare(
                'INSERT INTO log_aktivitas (id_user, aktivitas, keterangan) VALUES (?, ?, ?)'
            );
            $stmt->execute([$userId, $aktivitas, $keterangan]);
        } catch (\Throwable $e) {
            error_log('LogService error: ' . $e->getMessage());
        }
    }
}
