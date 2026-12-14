<?php
// api/yo.php · Dice si hay una sesión iniciada (y si es administrador)
require __DIR__ . '/comun.php';

if (!empty($_SESSION['cliente_id'])) {
    $admin = false;
    try {
        $st = $pdo->prepare('SELECT es_admin FROM clientes WHERE id = ?');
        $st->execute([$_SESSION['cliente_id']]);
        $admin = (int) $st->fetchColumn() === 1;
    } catch (PDOException $e) {
        // Si la columna es_admin aún no existe, simplemente no es administrador
    }
    responder(['logueado' => true, 'nombre' => $_SESSION['cliente_nombre'], 'admin' => $admin]);
}
responder(['logueado' => false]);
