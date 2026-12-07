<?php
namespace App\Core;

use App\Middleware\AuthMiddleware;
use App\Middleware\RoleMiddleware;

final class Router
{
    private array $routes = [];
    private string $prefix = '';
    private array $middleware = [];

    public function get(string $path, array|callable $handler, array $roles = []): void { $this->add('GET', $path, $handler, $roles); }
    public function post(string $path, array|callable $handler, array $roles = []): void { $this->add('POST', $path, $handler, $roles); }
    public function put(string $path, array|callable $handler, array $roles = []): void { $this->add('PUT', $path, $handler, $roles); }
    public function delete(string $path, array|callable $handler, array $roles = []): void { $this->add('DELETE', $path, $handler, $roles); }

    private function add(string $method, string $path, array|callable $handler, array $roles): void
    {
        $full = rtrim($this->prefix, '/') . '/' . ltrim($path, '/');
        $this->routes[] = [$method, rtrim($full, '/') ?: '/', $handler, $roles, $this->middleware];
    }

    public function group(string $prefix, array $middleware, callable $callback): void
    {
        $oldPrefix = $this->prefix;
        $oldMiddleware = $this->middleware;
        $this->prefix .= $prefix;
        $this->middleware = array_merge($this->middleware, $middleware);
        $callback($this);
        $this->prefix = $oldPrefix;
        $this->middleware = $oldMiddleware;
    }

    public function dispatch(): void
    {
        $method = $_SERVER['REQUEST_METHOD'] ?? 'GET';
        $uri = rawurldecode(parse_url($_SERVER['REQUEST_URI'] ?? '/', PHP_URL_PATH) ?: '/');
        // Frontend dan API berada dalam satu project; API diakses melalui /public/api.
        if (preg_match('#/public(/api(?:/.*)?$)#', $uri, $publicMatch)) {
            $uri = $publicMatch[1];
        } elseif (preg_match('#(/api(?:/.*)?$)#', $uri, $apiMatch)) {
            $uri = $apiMatch[1];
        }
        foreach ($this->routes as [$routeMethod, $pattern, $handler, $roles, $middleware]) {
            $regex = preg_replace_callback('/\{([a-zA-Z_][a-zA-Z0-9_]*)\}/', static fn($m) => '(?P<' . $m[1] . '>[^/]+)', $pattern);
            if ($method !== $routeMethod || !preg_match('#^' . $regex . '/?$#', $uri, $matches)) continue;
            $params = array_filter($matches, 'is_string', ARRAY_FILTER_USE_KEY);
            $user = null;
            foreach ($middleware as $mw) {
                if ($mw === AuthMiddleware::class || $mw instanceof AuthMiddleware) {
                    $user = AuthMiddleware::handle();
                }
            }
            if ($roles) RoleMiddleware::check($user, $roles);
            if (is_array($handler)) {
                [$class, $action] = $handler;
                (new $class())->$action($params, $user);
            } else {
                $handler($params, $user);
            }
            return;
        }
        Response::error('Endpoint tidak ditemukan.', 404);
    }
}
