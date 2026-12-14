<?php
// api/login.php · Inicia sesión
require __DIR__ . '/comun.php';
solo_post();

$d        = leer_json();
$email    = strtolower(trim($d['email'] ?? ''));
$password = $d['password'] ?? '';

try {
    $st = $pdo->prepare('SELECT id, nombre, password_hash FROM clientes WHERE email = ?');
    $st->execute([$email]);
    $cliente = $st->fetch();
} catch (PDOException $e) {
    responder(['error' => 'No se pudo iniciar sesión. Inténtalo más tarde.'], 500);
}

if (!$cliente || !password_verify($password, $cliente['password_hash'])) {
    usleep(400000);   // pequeña espera: frena los intentos automáticos
    // Mismo mensaje si falla el email o la contraseña (no revela qué emails existen)
    responder(['error' => 'Email o contraseña incorrectos.'], 401);
}

session_regenerate_id(true);
$_SESSION['cliente_id']     = (int) $cliente['id'];
$_SESSION['cliente_nombre'] = $cliente['nombre'];

responder(['ok' => true, 'nombre' => $cliente['nombre']]);
