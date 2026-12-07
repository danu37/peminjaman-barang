<?php
namespace App\Controllers;

use App\Core\Database;
use App\Core\Request;
use App\Core\Response;
use App\Services\AuthService;

final class AuthController extends BaseController
{
    public function login(): never
    {
        $data = $this->body();
        $this->validate($data, ['username'=>'required|string|max:50','password'=>'required|string']);
        $result = (new AuthService())->login(trim($data['username']), $data['password']);
        if (!$result) Response::error('Username/password salah atau akun tidak aktif.', 401);
        Response::success($result, 'Login berhasil');
    }

    public function register(): never
    {
        $data = $this->body();
        $this->validate($data, [
            'nama_lengkap' => 'required|string|max:100',
            'username'     => 'required|string|min:3|max:50',
            'no_telp'      => 'nullable|string|max:15',
            'password'     => 'required|string|min:8',
        ]);

        $username = trim((string)$data['username']);
        if (!preg_match('/^[a-zA-Z0-9._-]{3,50}$/', $username)) {
            Response::error('Validasi gagal.', 422, [
                'username' => ['Username hanya boleh berisi huruf, angka, titik, garis bawah, atau tanda hubung (3-50 karakter).'],
            ]);
        }

        if (isset($data['password_confirmation']) && $data['password'] !== $data['password_confirmation']) {
            Response::error('Validasi gagal.', 422, [
                'password_confirmation' => ['Konfirmasi password tidak cocok.'],
            ]);
        }

        $noTelp = isset($data['no_telp']) ? trim((string)$data['no_telp']) : '';
        if ($noTelp !== '' && !preg_match('/^[0-9+\-\s()]{7,15}$/', $noTelp)) {
            Response::error('Validasi gagal.', 422, [
                'no_telp' => ['Format nomor telepon tidak valid.'],
            ]);
        }

        $this->run(
            fn() => (new AuthService())->register([
                'nama_lengkap' => $data['nama_lengkap'],
                'username'     => $username,
                'no_telp'      => $noTelp !== '' ? $noTelp : null,
                'password'     => $data['password'],
            ]),
            'Pendaftaran berhasil. Silakan masuk dengan akun Anda.',
            201
        );
    }

    public function logout(array $params, array $user): never
    {
        $token = Request::bearerToken();
        if ($token) (new AuthService())->logout($token, (int)$user['id_user'], (string)$user['username']);
        Response::success(null, 'Logout berhasil');
    }

    public function profile(array $params, array $user): never
    {
        Response::success($user, 'Profil pengguna');
    }

    public function updateProfile(array $params, array $user): never
    {
        $d = $this->body();
        $this->validate($d, [
            'nama_lengkap' => 'required|string|max:100',
            'no_telp' => 'nullable|string|max:15',
            'password' => 'sometimes|nullable|string|min:8',
        ]);

        $noTelp = isset($d['no_telp']) && trim((string)$d['no_telp']) !== '' ? trim((string)$d['no_telp']) : null;
        if ($noTelp !== null && !preg_match('/^[0-9+\-\s()]{7,15}$/', $noTelp)) {
            Response::error('Validasi gagal.', 422, ['no_telp' => ['Format nomor telepon tidak valid.']]);
        }

        $sets = ['nama_lengkap = ?', 'no_telp = ?'];
        $vals = [trim((string)$d['nama_lengkap']), $noTelp];
        if (!empty($d['password'])) {
            $sets[] = 'password = ?';
            $vals[] = password_hash((string)$d['password'], PASSWORD_DEFAULT);
        }
        $vals[] = (int)$user['id_user'];

        $db = Database::connection();
        $stmt = $db->prepare('UPDATE users SET ' . implode(', ', $sets) . ' WHERE id_user = ?');
        $stmt->execute($vals);

        $get = $db->prepare('SELECT id_user, nama_lengkap, username, role, no_telp, status FROM users WHERE id_user = ? LIMIT 1');
        $get->execute([(int)$user['id_user']]);
        Response::success($get->fetch(), 'Profil berhasil diperbarui');
    }
}
