<?php
namespace App\Services;

use App\Core\Database;
use DomainException;
use RuntimeException;

final class DatabaseBackupService
{
    private const MAX_UPLOAD_BYTES = 10485760; // 10 MB

    private string $backupDir;
    private array $dbConfig;

    public function __construct()
    {
        $this->backupDir = BASE_PATH . '/storage/backups';
        $this->dbConfig = require BASE_PATH . '/config/database.php';
        $this->ensureBackupDir();
    }

    public function listBackups(): array
    {
        $files = glob($this->backupDir . '/*.sql') ?: [];
        $items = [];
        foreach ($files as $path) {
            $name = basename($path);
            if (!self::isValidFilename($name)) continue;
            $size = filesize($path) ?: 0;
            $mtime = filemtime($path) ?: time();
            $items[] = [
                'filename' => $name,
                'size_bytes' => $size,
                'size_label' => self::formatBytes($size),
                'created_at' => date('Y-m-d H:i:s', $mtime),
                'timestamp' => $mtime,
            ];
        }
        usort($items, static fn(array $a, array $b) => $b['timestamp'] <=> $a['timestamp']);
        return array_map(static function (array $item): array {
            unset($item['timestamp']);
            return $item;
        }, $items);
    }

    public function createBackup(string $prefix = 'backup'): array
    {
        $safePrefix = preg_replace('/[^a-zA-Z0-9_-]/', '_', $prefix) ?: 'backup';
        $dbName = (string)$this->dbConfig['database'];
        $filename = sprintf('%s_%s_%s.sql', $safePrefix, $dbName, date('Ymd_His'));
        $targetPath = $this->backupDir . '/' . $filename;

        // Hindari tabrakan nama jika dibuat di detik yang sama
        if (is_file($targetPath)) {
            $filename = sprintf('%s_%s_%s_%s.sql', $safePrefix, $dbName, date('Ymd_His'), substr(bin2hex(random_bytes(2)), 0, 4));
            $targetPath = $this->backupDir . '/' . $filename;
        }

        $mysqldump = $this->findBinary('mysqldump');
        // Gunakan --triggers tanpa --routines/--events agar aman dari bug crash
        // DROP FUNCTION pada MariaDB 10.4 XAMPP saat restore; routine DB tetap terjaga.
        $cmd = [
            $mysqldump,
            '--host=' . $this->dbConfig['host'],
            '--port=' . $this->dbConfig['port'],
            '--user=' . $this->dbConfig['username'],
            '--default-character-set=' . ($this->dbConfig['charset'] ?? 'utf8mb4'),
            '--single-transaction',
            '--triggers',
            '--add-drop-table',
            $dbName,
        ];

        $descriptors = [
            0 => ['pipe', 'r'],
            1 => ['file', $targetPath, 'wb'],
            2 => ['pipe', 'w'],
        ];

        $env = $this->buildEnv();
        $process = proc_open($cmd, $descriptors, $pipes, null, $env);
        if (!is_resource($process)) {
            throw new RuntimeException('Gagal menjalankan proses mysqldump.');
        }

        fclose($pipes[0]);
        $stderr = stream_get_contents($pipes[2]) ?: '';
        fclose($pipes[2]);
        $exitCode = proc_close($process);

        if ($exitCode !== 0 || !is_file($targetPath) || filesize($targetPath) === 0) {
            if (is_file($targetPath)) @unlink($targetPath);
            error_log('mysqldump failed: ' . trim($stderr));
            throw new RuntimeException('Backup database gagal dibuat.');
        }

        $size = filesize($targetPath) ?: 0;
        return [
            'filename' => $filename,
            'size_bytes' => $size,
            'size_label' => self::formatBytes($size),
            'created_at' => date('Y-m-d H:i:s', filemtime($targetPath) ?: time()),
            'database' => $dbName,
        ];
    }

    public function resolveBackupPath(string $filename): string
    {
        $base = basename($filename);
        if (!self::isValidFilename($base)) {
            throw new DomainException('Nama file backup tidak valid.');
        }
        $path = $this->backupDir . '/' . $base;
        if (!is_file($path)) {
            throw new DomainException('File backup tidak ditemukan.');
        }
        return $path;
    }

    public function deleteBackup(string $filename): void
    {
        $path = $this->resolveBackupPath($filename);
        if (!@unlink($path)) {
            throw new RuntimeException('Gagal menghapus file backup.');
        }
    }

    public function restoreFromFile(string $sqlPath, ?string $activeBearerToken = null): array
    {
        if (!is_file($sqlPath) || !is_readable($sqlPath)) {
            throw new DomainException('File SQL tidak dapat dibaca.');
        }
        $size = filesize($sqlPath) ?: 0;
        if ($size === 0) {
            throw new DomainException('File SQL kosong.');
        }
        if ($size > self::MAX_UPLOAD_BYTES) {
            throw new DomainException('Ukuran file SQL melebihi batas 10 MB.');
        }

        // Validasi konten dasar agar bukan file biner sembarangan
        $head = file_get_contents($sqlPath, false, null, 0, 2048) ?: '';
        if (str_contains($head, "\0")) {
            throw new DomainException('File bukan dokumen SQL teks yang valid.');
        }

        // Simpan token aktif admin sebelum restore agar sesi tidak terputus
        $tokenRow = $this->captureActiveToken($activeBearerToken);

        // Buat snapshot keamanan otomatis sebelum menimpa database
        $safetyBackup = $this->createBackup('backup_pre_restore');

        $mysql = $this->findBinary('mysql');
        $dbName = (string)$this->dbConfig['database'];
        $cmd = [
            $mysql,
            '--host=' . $this->dbConfig['host'],
            '--port=' . $this->dbConfig['port'],
            '--user=' . $this->dbConfig['username'],
            '--default-character-set=' . ($this->dbConfig['charset'] ?? 'utf8mb4'),
            $dbName,
        ];

        $descriptors = [
            0 => ['file', $sqlPath, 'rb'],
            1 => ['pipe', 'w'],
            2 => ['pipe', 'w'],
        ];

        $env = $this->buildEnv();
        $process = proc_open($cmd, $descriptors, $pipes, null, $env);
        if (!is_resource($process)) {
            throw new RuntimeException('Gagal menjalankan proses mysql restore.');
        }

        $stdout = stream_get_contents($pipes[1]) ?: '';
        $stderr = stream_get_contents($pipes[2]) ?: '';
        fclose($pipes[1]);
        fclose($pipes[2]);
        $exitCode = proc_close($process);

        if ($exitCode !== 0) {
            error_log('mysql restore failed: ' . trim($stderr . ' ' . $stdout));
            throw new DomainException('Restore database gagal. Pastikan file SQL valid dan sesuai struktur database.');
        }

        // Pastikan tabel api_tokens tetap ada & sesi admin tetap valid
        $this->ensureTokenTableAndSession($tokenRow);

        return [
            'database' => $dbName,
            'safety_backup' => $safetyBackup['filename'],
            'restored_at' => date('Y-m-d H:i:s'),
        ];
    }

    public static function maxUploadBytes(): int
    {
        return self::MAX_UPLOAD_BYTES;
    }

    public static function isValidFilename(string $name): bool
    {
        return (bool)preg_match('/^[a-zA-Z0-9_-]+\.sql$/', $name);
    }

    private function ensureBackupDir(): void
    {
        if (!is_dir($this->backupDir) && !mkdir($this->backupDir, 0750, true) && !is_dir($this->backupDir)) {
            throw new RuntimeException('Direktori storage/backups tidak dapat dibuat.');
        }
        $htaccess = $this->backupDir . '/.htaccess';
        if (!is_file($htaccess)) {
            @file_put_contents($htaccess, "Options -Indexes\nRequire all denied\n");
        }
    }

    private function findBinary(string $name): string
    {
        $candidates = [
            'C:\\xampp\\mysql\\bin\\' . $name . '.exe',
            'C:\\xampp\\mysql\\bin\\' . $name,
            $name,
        ];
        foreach ($candidates as $path) {
            if ($path === $name || is_file($path)) {
                return $path;
            }
        }
        return $name;
    }

    private function buildEnv(): ?array
    {
        $password = (string)($this->dbConfig['password'] ?? '');
        if ($password === '') {
            return null;
        }
        $env = getenv();
        if (!is_array($env)) $env = [];
        $env['MYSQL_PWD'] = $password;
        return $env;
    }

    private function captureActiveToken(?string $bearerToken): ?array
    {
        if (!$bearerToken) return null;
        try {
            $stmt = Database::connection()->prepare(
                'SELECT id_user, token_hash, expires_at FROM api_tokens WHERE token_hash = ? LIMIT 1'
            );
            $stmt->execute([hash('sha256', $bearerToken)]);
            $row = $stmt->fetch();
            return $row ?: null;
        } catch (\Throwable) {
            return null;
        }
    }

    private function ensureTokenTableAndSession(?array $tokenRow): void
    {
        try {
            $db = Database::connection();
            $db->exec(
                'CREATE TABLE IF NOT EXISTS api_tokens (
                    id_token INT AUTO_INCREMENT PRIMARY KEY,
                    id_user INT NOT NULL,
                    token_hash CHAR(64) NOT NULL UNIQUE,
                    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
                    expires_at DATETIME NOT NULL,
                    CONSTRAINT fk_api_tokens_user FOREIGN KEY (id_user)
                        REFERENCES users(id_user) ON UPDATE CASCADE ON DELETE CASCADE,
                    INDEX idx_api_tokens_expiry (expires_at)
                ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4'
            );
            if ($tokenRow) {
                $stmt = $db->prepare(
                    'INSERT IGNORE INTO api_tokens (id_user, token_hash, expires_at) VALUES (?, ?, ?)'
                );
                $stmt->execute([$tokenRow['id_user'], $tokenRow['token_hash'], $tokenRow['expires_at']]);
            }
        } catch (\Throwable $e) {
            error_log('Post-restore token preservation warning: ' . $e->getMessage());
        }
    }

    private static function formatBytes(int $bytes): string
    {
        if ($bytes >= 1048576) return number_format($bytes / 1048576, 2) . ' MB';
        if ($bytes >= 1024) return number_format($bytes / 1024, 1) . ' KB';
        return $bytes . ' B';
    }
}
