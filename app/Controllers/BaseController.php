<?php
namespace App\Controllers;

use App\Core\Request;
use App\Core\Response;
use App\Core\Validator;
use DomainException;
use Throwable;

abstract class BaseController
{
    protected function body(): array { return Request::input(); }
    protected function validate(array $data, array $rules): array { return Validator::validate($data, $rules); }
    protected function id(array $params): int { return Request::intParam($params, 'id'); }
    protected function run(callable $callback, string $success = 'Berhasil', int $status = 200): never
    {
        try { Response::success($callback(), $success, $status); }
        catch (DomainException $e) { Response::error($e->getMessage(), 422); }
        catch (Throwable $e) {
            error_log((string)$e);
            Response::error('Permintaan gagal diproses.', 500);
        }
    }
}
