<?php
declare(strict_types=1);

define('APP_ROOT', dirname(__DIR__));

$config = require APP_ROOT . '/config.php';
if (is_file(APP_ROOT . '/config.local.php')) {
    $config = array_replace_recursive($config, require APP_ROOT . '/config.local.php');
}

spl_autoload_register(function (string $class): void {
    $file = APP_ROOT . '/src/' . $class . '.php';
    if (is_file($file)) {
        require $file;
    }
});

require APP_ROOT . '/includes/helpers.php';

define('BASE_URL', detect_base_url());
define('IS_API', str_starts_with(str_replace('\\', '/', substr((string) realpath($_SERVER['SCRIPT_FILENAME']), strlen(APP_ROOT))), '/api/'));

set_exception_handler(function (Throwable $e): void {
    error_log((string) $e);
    $message = $e instanceof RuntimeException && str_starts_with($e->getMessage(), 'Could not connect')
        ? $e->getMessage()
        : 'Something went wrong on our side. Please try again.';
    if (IS_API) {
        json_response(500, ['error' => $message]);
    }
    http_response_code(500);
    $pageTitle = 'Error';
    $errorMessage = $message;
    require APP_ROOT . '/includes/error.php';
    exit;
});

session_name('deptlib_session');
session_set_cookie_params([
    'lifetime' => 0,
    'path' => BASE_URL === '' ? '/' : BASE_URL . '/',
    'httponly' => true,
    'samesite' => 'Lax',
    'secure' => !empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off',
]);
session_start();

header('X-Content-Type-Options: nosniff');
header('X-Frame-Options: DENY');
header('Referrer-Policy: same-origin');

Database::configure($config['db']);
