<?php
namespace App\Core;

final class Request
{
    private static ?array $json = null;

    public static function input(): array
    {
        if (self::$json !== null) return self::$json;
        $raw = file_get_contents('php://input');
        if ($raw === false || trim($raw) === '') return self::$json = $_POST;
        $decoded = json_decode($raw, true);
        if (!is_array($decoded)) Response::error('Body harus berupa JSON object yang valid.', 400);
        return self::$json = $decoded;
    }

    public static function query(string $key, mixed $default = null): mixed
    {
        return $_GET[$key] ?? $default;
    }

    public static function bearerToken(): ?string
    {
        $header = $_SERVER['HTTP_AUTHORIZATION']
            ?? $_SERVER['REDIRECT_HTTP_AUTHORIZATION']
            ?? '';
        if ($header === '' && function_exists('getallheaders')) {
            foreach (getallheaders() as $key => $val) {
                if (strcasecmp((string)$key, 'Authorization') === 0) {
                    $header = (string)$val;
                    break;
                }
            }
        }
        if (!preg_match('/^Bearer\s+(.+)$/i', $header, $m)) return null;
        return trim($m[1]);
    }

    public static function intParam(array $params, string $key): int
    {
        $value = $params[$key] ?? '';
        if (!ctype_digit((string)$value) || (int)$value < 1) Response::error('Parameter ID tidak valid.', 422);
        return (int)$value;
    }
}
