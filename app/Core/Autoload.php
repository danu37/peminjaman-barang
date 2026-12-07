<?php
namespace App\Core;

final class Autoload
{
    public static function register(): void
    {
        spl_autoload_register(static function (string $class): void {
            $prefix = 'App\\';
            if (!str_starts_with($class, $prefix)) return;
            $relative = substr($class, strlen($prefix));
            $file = BASE_PATH . '/app/' . str_replace('\\', '/', $relative) . '.php';
            if (is_file($file)) require $file;
        });
    }
}
