<?php
namespace App\Middleware;

use App\Core\Response;

final class RoleMiddleware
{
    public static function check(?array $user, array $roles): void
    {
        if (!$user || !in_array($user['role'], $roles, true)) {
            Response::error('Anda tidak memiliki hak akses.', 403);
        }
    }
}
