<?php
// api/logout.php · Cierra la sesión
require __DIR__ . '/comun.php';
solo_post();

$_SESSION = [];
if (ini_get('session.use_cookies')) {
    $p = session_get_cookie_params();
    setcookie(session_name(), '', time() - 3600, $p['path'], $p['domain'], $p['secure'], $p['httponly']);
}
session_destroy();

responder(['ok' => true]);
