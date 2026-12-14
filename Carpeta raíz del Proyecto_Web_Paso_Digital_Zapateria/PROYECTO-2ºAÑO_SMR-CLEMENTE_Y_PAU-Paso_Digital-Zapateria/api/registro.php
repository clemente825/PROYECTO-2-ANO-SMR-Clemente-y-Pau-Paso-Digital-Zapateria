<?php
// api/registro.php · Crea una cuenta de cliente
require __DIR__ . '/comun.php';
solo_post();

$d        = leer_json();
$nombre   = trim($d['nombre'] ?? '');
$email    = strtolower(trim($d['email'] ?? ''));
$password = $d['password'] ?? '';
$telefono = trim($d['telefono'] ?? '');
$direccion = trim($d['direccion'] ?? '');
$acepta   = !empty($d['acepta']);

// ----- Validación en el servidor (la del navegador no basta) -----
if (mb_strlen($nombre) < 2 || mb_strlen($nombre) > 100)
    responder(['error' => 'Escribe tu nombre (mínimo 2 letras).'], 422);
if (!filter_var($email, FILTER_VALIDATE_EMAIL) || strlen($email) > 150)
    responder(['error' => 'El email no es válido.'], 422);
if (strlen($password) < 8)
    responder(['error' => 'La contraseña debe tener al menos 8 caracteres.'], 422);
if (strlen($password) > 72)   // límite de bcrypt
    responder(['error' => 'La contraseña no puede superar los 72 caracteres.'], 422);
if ($telefono !== '' && !preg_match('/^[0-9+\s]{9,20}$/', $telefono))
    responder(['error' => 'El teléfono no es válido.'], 422);
if (mb_strlen($direccion) > 200)
    responder(['error' => 'La dirección es demasiado larga.'], 422);
if (!$acepta)
    responder(['error' => 'Debes aceptar la política de privacidad.'], 422);

try {
    $st = $pdo->prepare(
        'INSERT INTO clientes (nombre, email, password_hash, telefono, direccion, consentimiento_en)
         VALUES (?, ?, ?, ?, ?, NOW())'
    );
    $st->execute([
        $nombre,
        $email,
        password_hash($password, PASSWORD_DEFAULT),   // nunca se guarda la contraseña en claro
        $telefono !== ''  ? $telefono  : null,
        $direccion !== '' ? $direccion : null,
    ]);
} catch (PDOException $e) {
    if ($e->getCode() === '23000')   // email duplicado (columna UNIQUE)
        responder(['error' => 'Ya existe una cuenta con ese email.'], 409);
    responder(['error' => 'No se pudo crear la cuenta. Inténtalo más tarde.'], 500);
}

session_regenerate_id(true);
$_SESSION['cliente_id']     = (int) $pdo->lastInsertId();
$_SESSION['cliente_nombre'] = $nombre;

responder(['ok' => true, 'nombre' => $nombre], 201);
