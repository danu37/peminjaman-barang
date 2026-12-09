<?php
namespace App\Controllers;

use App\Core\Request;
use App\Core\Response;
use App\Services\DatabaseBackupService;
use App\Services\LogService;

final class DatabaseController extends BaseController
{
    public function index(): never
    {
        $this->run(function (): array {
            $config = require BASE_PATH . '/config/database.php';
            $service = new DatabaseBackupService();
            return [
                'database' => $config['database'],
                'backups' => $service->listBackups(),
            ];
        });
    }

    public function backup(array $params, array $user): never
    {
        $this->run(function () use ($user): array {
            $service = new DatabaseBackupService();
            $meta = $service->createBackup();
            LogService::record((int)$user['id_user'], 'BACKUP DATABASE', "Membuat backup database: {$meta['filename']}");
            return $meta;
        }, 'Backup database berhasil dibuat', 201);
    }

    public function download(array $params): never
    {
        $filename = (string)($params['filename'] ?? '');
        try {
            $service = new DatabaseBackupService();
            $path = $service->resolveBackupPath($filename);
            $safeName = basename($path);

            header('Content-Type: application/sql; charset=utf-8');
            header('Content-Disposition: attachment; filename="' . $safeName . '"');
            header('Content-Length: ' . (string)(filesize($path) ?: 0));
            header('Cache-Control: no-store, no-cache, must-revalidate');
            readfile($path);
            exit;
        } catch (\DomainException $e) {
            Response::error($e->getMessage(), 404);
        }
    }

    public function destroy(array $params, array $user): never
    {
        $filename = (string)($params['filename'] ?? '');
        $this->run(function () use ($filename, $user): null {
            $service = new DatabaseBackupService();
            $service->deleteBackup($filename);
            LogService::record((int)$user['id_user'], 'HAPUS BACKUP', "Menghapus file backup: " . basename($filename));
            return null;
        }, 'File backup berhasil dihapus');
    }

    public function restore(array $params, array $user): never
    {
        $token = Request::bearerToken();
        $service = new DatabaseBackupService();

        // Mode 1: Upload file .sql melalui multipart/form-data
        if (!empty($_FILES['sql_file'])) {
            $file = $_FILES['sql_file'];
            if (($file['error'] ?? UPLOAD_ERR_NO_FILE) !== UPLOAD_ERR_OK) {
                Response::error('Upload file SQL gagal. Pastikan ukuran file maksimal 10 MB.', 422);
            }
            $origName = (string)($file['name'] ?? '');
            if (strtolower(pathinfo($origName, PATHINFO_EXTENSION)) !== 'sql') {
                Response::error('Format file harus berekstensi .sql.', 422);
            }
            if ((int)($file['size'] ?? 0) > DatabaseBackupService::maxUploadBytes()) {
                Response::error('Ukuran file SQL maksimal 10 MB.', 422);
            }
            $tmpPath = (string)($file['tmp_name'] ?? '');
            if ($tmpPath === '' || !is_uploaded_file($tmpPath)) {
                Response::error('File upload tidak valid.', 422);
            }

            $this->run(function () use ($service, $tmpPath, $token, $user, $origName): array {
                $result = $service->restoreFromFile($tmpPath, $token);
                LogService::record((int)$user['id_user'], 'RESTORE DATABASE', "Restore database dari file upload: " . basename($origName));
                return $result;
            }, 'Database berhasil di-restore');
        }

        // Mode 2: Restore dari snapshot backup yang tersimpan di server
        $body = $this->body();
        $this->validate($body, ['filename' => 'required|string|max:120']);
        $filename = trim((string)$body['filename']);

        $this->run(function () use ($service, $filename, $token, $user): array {
            $path = $service->resolveBackupPath($filename);
            $result = $service->restoreFromFile($path, $token);
            LogService::record((int)$user['id_user'], 'RESTORE DATABASE', "Restore database dari backup server: " . basename($filename));
            return $result;
        }, 'Database berhasil di-restore');
    }
}
