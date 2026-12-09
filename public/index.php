<?php
declare(strict_types=1);

require dirname(__DIR__) . '/bootstrap.php';

use App\Core\Router;
use App\Core\Response;
use App\Middleware\AuthMiddleware;
use App\Controllers\AuthController;
use App\Controllers\UserController;
use App\Controllers\KategoriController;
use App\Controllers\BarangController;
use App\Controllers\PeminjamanController;
use App\Controllers\PengembalianController;
use App\Controllers\DashboardController;
use App\Controllers\DatabaseController;
use App\Controllers\LaporanController;
use App\Controllers\ChatbotController;

$router = new Router();
$auth = new AuthMiddleware();

$router->post('/api/login', [AuthController::class, 'login']);
$router->post('/api/register', [AuthController::class, 'register']);
$router->get('/api/health', fn() => Response::success(['status' => 'ok'], 'API berjalan'));

$router->group('/api', [$auth], function (Router $r) {
    $r->post('/logout', [AuthController::class, 'logout']);
    $r->get('/profile', [AuthController::class, 'profile']);
    $r->put('/profile', [AuthController::class, 'updateProfile']);

    $r->get('/users', [UserController::class, 'index'], ['admin']);
    $r->post('/users', [UserController::class, 'store'], ['admin']);
    $r->get('/users/{id}', [UserController::class, 'show'], ['admin']);
    $r->put('/users/{id}', [UserController::class, 'update'], ['admin']);
    $r->delete('/users/{id}', [UserController::class, 'destroy'], ['admin']);

    $r->get('/kategori', [KategoriController::class, 'index']);
    $r->get('/kategori/{id}', [KategoriController::class, 'show']);
    $r->post('/kategori', [KategoriController::class, 'store'], ['admin']);
    $r->put('/kategori/{id}', [KategoriController::class, 'update'], ['admin']);
    $r->delete('/kategori/{id}', [KategoriController::class, 'destroy'], ['admin']);

    $r->get('/barang', [BarangController::class, 'index']);
    $r->get('/barang/{id}', [BarangController::class, 'show']);
    $r->get('/barcode/{code}', [BarangController::class, 'barcode']);
    $r->post('/barang', [BarangController::class, 'store'], ['admin', 'petugas']);
    $r->put('/barang/{id}', [BarangController::class, 'update'], ['admin']);
    $r->delete('/barang/{id}', [BarangController::class, 'destroy'], ['admin']);

    $r->get('/peminjaman', [PeminjamanController::class, 'index']);
    $r->get('/peminjaman/{id}', [PeminjamanController::class, 'show']);
    $r->post('/peminjaman', [PeminjamanController::class, 'store'], ['peminjam']);
    $r->post('/peminjaman/{id}/setujui', [PeminjamanController::class, 'approve'], ['admin', 'petugas']);
    $r->post('/peminjaman/{id}/tolak', [PeminjamanController::class, 'reject'], ['admin', 'petugas']);

    $r->get('/pengembalian', [PengembalianController::class, 'index'], ['admin', 'petugas']);
    $r->post('/pengembalian', [PengembalianController::class, 'store'], ['admin', 'petugas']);

    $r->get('/dashboard', [DashboardController::class, 'index']);
    $r->get('/laporan/peminjaman', [LaporanController::class, 'peminjaman'], ['admin', 'petugas']);
    $r->get('/laporan/inventaris', [LaporanController::class, 'inventaris'], ['admin', 'petugas']);
    $r->get('/laporan/pengembalian', [LaporanController::class, 'pengembalian'], ['admin', 'petugas']);
    $r->get('/laporan/terlambat', [LaporanController::class, 'terlambat'], ['admin', 'petugas']);
    $r->get('/laporan/denda', [LaporanController::class, 'denda'], ['admin', 'petugas']);
    $r->get('/laporan/aktivitas', [LaporanController::class, 'aktivitas'], ['admin']);

    $r->get('/database/backups', [DatabaseController::class, 'index'], ['admin']);
    $r->post('/database/backup', [DatabaseController::class, 'backup'], ['admin']);
    $r->get('/database/backups/{filename}', [DatabaseController::class, 'download'], ['admin']);
    $r->delete('/database/backups/{filename}', [DatabaseController::class, 'destroy'], ['admin']);
    $r->post('/database/restore', [DatabaseController::class, 'restore'], ['admin']);

    $r->post('/chatbot', [ChatbotController::class, 'chat']);
});

try {
    $router->dispatch();
} catch (Throwable $e) {
    error_log((string) $e);
    Response::error('Terjadi kesalahan pada server.', 500);
}
