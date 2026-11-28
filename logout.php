<?php
require __DIR__ . '/includes/bootstrap.php';

if (!is_post()) {
    redirect('index.php');
}
require_csrf();

$_SESSION = [];
$params = session_get_cookie_params();
setcookie(session_name(), '', [
    'expires' => time() - 3600,
    'path' => $params['path'],
    'httponly' => true,
    'samesite' => 'Lax',
]);
session_destroy();

redirect('login.php?bye=1');
