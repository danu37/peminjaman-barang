<?php
namespace App\Middleware;

use App\Core\Database;
use App\Core\Request;
use App\Core\Response;

final class AuthMiddleware
{
    public static function handle(): array
    {
        $token = Request::bearerToken();
        if (!$token) Response::error('Token autentikasi diperlukan.', 401);
        $db = Database::connection();
        $stmt = $db->prepare("SELECT u.id_user,u.nama_lengkap,u.username,u.role,u.no_telp,u.status
            FROM api_tokens t JOIN users u ON u.id_user=t.id_user
            WHERE t.token_hash=? AND t.expires_at > NOW() AND u.status='aktif' LIMIT 1");
        $stmt->execute([hash('sha256', $token)]);
        $user = $stmt->fetch();
        if (!$user) Response::error('Token tidak valid atau kedaluwarsa.', 401);
        return $user;
    }
}
