<?php
namespace App\Controllers;

use App\Core\Database;
use App\Core\Response;
use App\Services\LogService;

final class UserController extends BaseController
{
    public function index(): never
    {
        $db = Database::connection();
        $where = [];
        $values = [];

        if (!empty($_GET['search'])) {
            $q = '%' . trim((string)$_GET['search']) . '%';
            $where[] = '(nama_lengkap LIKE ? OR username LIKE ? OR no_telp LIKE ?)';
            $values[] = $q;
            $values[] = $q;
            $values[] = $q;
        }
        if (!empty($_GET['role']) && in_array($_GET['role'], ['admin', 'petugas', 'peminjam'], true)) {
            $where[] = 'role = ?';
            $values[] = $_GET['role'];
        }
        if (!empty($_GET['status']) && in_array($_GET['status'], ['aktif', 'nonaktif'], true)) {
            $where[] = 'status = ?';
            $values[] = $_GET['status'];
        }

        $w = $where ? ' WHERE ' . implode(' AND ', $where) : '';
        $page = max(1, (int)($_GET['page'] ?? 1));
        $limit = 15;
        $offset = ($page - 1) * $limit;

        $countStmt = $db->prepare('SELECT COUNT(*) FROM users' . $w);
        $countStmt->execute($values);
        $total = (int)$countStmt->fetchColumn();

        $stmt = $db->prepare('SELECT id_user,nama_lengkap,username,role,no_telp,status,created_at FROM users' . $w . ' ORDER BY id_user DESC LIMIT ? OFFSET ?');
        foreach ($values as $i => $v) {
            $stmt->bindValue($i + 1, $v);
        }
        $stmt->bindValue(count($values) + 1, $limit, \PDO::PARAM_INT);
        $stmt->bindValue(count($values) + 2, $offset, \PDO::PARAM_INT);
        $stmt->execute();

        Response::success(['items' => $stmt->fetchAll(), 'pagination' => ['page' => $page, 'per_page' => $limit, 'total' => $total]]);
    }

    public function show(array $p): never
    {
        $s = Database::connection()->prepare('SELECT id_user,nama_lengkap,username,role,no_telp,status,created_at FROM users WHERE id_user=?');
        $s->execute([$this->id($p)]);
        $row = $s->fetch();
        if (!$row) Response::error('Pengguna tidak ditemukan.', 404);
        Response::success($row);
    }

    public function store(array $p, array $user): never
    {
        $d = $this->body();
        $this->validate($d, [
            'nama_lengkap' => 'required|string|max:100',
            'username'     => 'required|string|max:50',
            'password'     => 'required|string|min:8',
            'role'         => 'required|in:admin,petugas,peminjam',
            'no_telp'      => 'nullable|string|max:15',
            'status'       => 'sometimes|in:aktif,nonaktif',
        ]);
        $db = Database::connection();
        $username = trim((string)$d['username']);
        try {
            $s = $db->prepare('INSERT INTO users(nama_lengkap,username,password,role,no_telp,status) VALUES(?,?,?,?,?,?)');
            $s->execute([
                trim((string)$d['nama_lengkap']),
                $username,
                password_hash($d['password'], PASSWORD_DEFAULT),
                $d['role'],
                $d['no_telp'] ?? null,
                $d['status'] ?? 'aktif',
            ]);
        } catch (\PDOException $e) {
            if ($e->getCode() === '23000') Response::error('Username sudah digunakan.', 422);
            throw $e;
        }
        $newId = (int)$db->lastInsertId();
        LogService::record((int)$user['id_user'], 'TAMBAH PENGGUNA', "Menambahkan pengguna {$username} ({$d['role']})");
        Response::success(['id_user' => $newId], 'Pengguna berhasil dibuat', 201);
    }

    public function update(array $p): never
    {
        $id = $this->id($p);
        $d = $this->body();
        $this->validate($d, [
            'nama_lengkap' => 'sometimes|required|string|max:100',
            'username'     => 'sometimes|required|string|max:50',
            'password'     => 'sometimes|nullable|string|min:8',
            'role'         => 'sometimes|in:admin,petugas,peminjam',
            'no_telp'      => 'nullable|string|max:15',
            'status'       => 'sometimes|in:aktif,nonaktif',
        ]);
        $allowed = ['nama_lengkap', 'username', 'role', 'no_telp', 'status'];
        $sets = [];
        $values = [];
        foreach ($allowed as $f) {
            if (array_key_exists($f, $d)) {
                $sets[] = "$f=?";
                $values[] = is_string($d[$f]) ? trim($d[$f]) : $d[$f];
            }
        }
        if (!empty($d['password'])) {
            $sets[] = 'password=?';
            $values[] = password_hash($d['password'], PASSWORD_DEFAULT);
        }
        if (!$sets) Response::error('Tidak ada data yang diubah.', 422);
        $values[] = $id;
        try {
            $s = Database::connection()->prepare('UPDATE users SET ' . implode(',', $sets) . ' WHERE id_user=?');
            $s->execute($values);
        } catch (\PDOException $e) {
            if ($e->getCode() === '23000') Response::error('Username sudah digunakan.', 422);
            throw $e;
        }
        if (!$s->rowCount() && !self::exists($id)) Response::error('Pengguna tidak ditemukan.', 404);
        Response::success(null, 'Pengguna berhasil diperbarui');
    }

    public function destroy(array $p, array $user): never
    {
        $id = $this->id($p);
        if ($id === (int)$user['id_user']) Response::error('Tidak dapat menghapus akun sendiri.', 422);
        $db = Database::connection();
        try {
            $s = $db->prepare('DELETE FROM users WHERE id_user=?');
            $s->execute([$id]);
        } catch (\PDOException $e) {
            Response::error('Pengguna masih memiliki relasi transaksi sehingga tidak dapat dihapus.', 409);
        }
        if (!$s->rowCount()) Response::error('Pengguna tidak ditemukan.', 404);
        Response::success(null, 'Pengguna berhasil dihapus');
    }

    private static function exists(int $id): bool
    {
        $s = Database::connection()->prepare('SELECT 1 FROM users WHERE id_user=?');
        $s->execute([$id]);
        return (bool)$s->fetchColumn();
    }
}
