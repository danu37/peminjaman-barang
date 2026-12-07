<?php
namespace App\Services;

use App\Core\Database;
use DomainException;
use PDO;
use PDOException;

final class AuthService
{
    public function register(array $data): array
    {
        $db = Database::connection();
        $username = trim((string)$data['username']);
        $check = $db->prepare('SELECT 1 FROM users WHERE username = ? LIMIT 1');
        $check->execute([$username]);
        if ($check->fetchColumn()) {
            throw new DomainException('Username sudah digunakan.');
        }

        $namaLengkap = trim((string)$data['nama_lengkap']);
        $noTelp = isset($data['no_telp']) && trim((string)$data['no_telp']) !== ''
            ? trim((string)$data['no_telp'])
            : null;
        $passwordHash = password_hash((string)$data['password'], PASSWORD_DEFAULT);

        try {
            $stmt = $db->prepare(
                'INSERT INTO users (nama_lengkap, username, password, role, no_telp, status) VALUES (?, ?, ?, ?, ?, ?)'
            );
            $stmt->execute([$namaLengkap, $username, $passwordHash, 'peminjam', $noTelp, 'aktif']);
        } catch (PDOException $e) {
            if ($e->getCode() === '23000') {
                throw new DomainException('Username sudah digunakan.');
            }
            throw $e;
        }

        $idUser = (int)$db->lastInsertId();
        LogService::record($idUser, 'REGISTER', "Pendaftaran akun peminjam baru: {$username}");
        $userStmt = $db->prepare(
            'SELECT id_user, nama_lengkap, username, role, no_telp, status, created_at FROM users WHERE id_user = ? LIMIT 1'
        );
        $userStmt->execute([$idUser]);
        return $userStmt->fetch();
    }

    public function login(string $username, string $password): array|false
    {
        $db = Database::connection();
        $stmt = $db->prepare('SELECT * FROM users WHERE username=? LIMIT 1');
        $stmt->execute([$username]);
        $user = $stmt->fetch();
        if (!$user || $user['status'] !== 'aktif') return false;

        $stored = (string)$user['password'];
        $valid = password_verify($password, $stored);
        // Kompatibilitas dengan data sampel SQL lama yang memakai SHA-256.
        if (!$valid && preg_match('/^[a-f0-9]{64}$/i', $stored)) {
            $valid = hash_equals(strtolower($stored), hash('sha256', $password));
            if ($valid) {
                $upgrade = $db->prepare('UPDATE users SET password=? WHERE id_user=?');
                $upgrade->execute([password_hash($password, PASSWORD_DEFAULT), $user['id_user']]);
            }
        }
        if (!$valid) return false;

        $token = bin2hex(random_bytes(32));
        $hash = hash('sha256', $token);
        $hours = (int)(require BASE_PATH . '/config/app.php')['token_lifetime_hours'];
        try {
            $stmt = $db->prepare('INSERT INTO api_tokens (id_user,token_hash,expires_at) VALUES (?,?,DATE_ADD(NOW(), INTERVAL ? HOUR))');
            $stmt->execute([$user['id_user'], $hash, $hours]);
        } catch (PDOException $e) {
            if ($e->getCode() !== '42S02') {
                throw $e;
            }
            $this->ensureTokenTable($db);
            $stmt = $db->prepare('INSERT INTO api_tokens (id_user,token_hash,expires_at) VALUES (?,?,DATE_ADD(NOW(), INTERVAL ? HOUR))');
            $stmt->execute([$user['id_user'], $hash, $hours]);
        }

        LogService::record((int)$user['id_user'], 'LOGIN', "User {$user['username']} login ke sistem");
        unset($user['password']);
        return ['token' => $token, 'user' => $user];
    }

    public function logout(string $token, ?int $userId = null, string $username = ''): void
    {
        $stmt = Database::connection()->prepare('DELETE FROM api_tokens WHERE token_hash=?');
        $stmt->execute([hash('sha256', $token)]);
        if ($userId !== null) {
            LogService::record($userId, 'LOGOUT', "User {$username} logout dari sistem");
        }
    }

    private function ensureTokenTable(PDO $db): void
    {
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
    }
}
