<?php
// api/comun.php · Utilidades compartidas: conexión, sesión y respuestas JSON
require __DIR__ . '/db.php';

header('Content-Type: application/json; charset=utf-8');

// La cookie de sesión no es accesible desde JavaScript (HttpOnly) y solo
// viaja por HTTPS cuando la página se sirve por HTTPS.
session_set_cookie_params([
    'lifetime' => 0,
    'path'     => '/',
    'httponly' => true,
    'samesite' => 'Lax',
    'secure'   => !empty($_SERVER['HTTPS']),
]);
session_start();

function responder(array $datos, int $codigo = 200): void {
    http_response_code($codigo);
    echo json_encode($datos, JSON_UNESCAPED_UNICODE);
    exit;
}

function leer_json(): array {
    $datos = json_decode(file_get_contents('php://input'), true);
    return is_array($datos) ? $datos : [];
}

function solo_post(): void {
    if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
        responder(['error' => 'Método no permitido'], 405);
    }
}
