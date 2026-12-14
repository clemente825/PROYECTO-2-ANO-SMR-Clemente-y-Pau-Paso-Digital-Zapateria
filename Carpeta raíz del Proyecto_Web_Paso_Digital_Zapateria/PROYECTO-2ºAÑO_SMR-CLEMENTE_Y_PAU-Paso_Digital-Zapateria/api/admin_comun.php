<?php
// api/admin_comun.php · Comprobación de acceso al panel de administración.
// Se consulta la base de datos en CADA petición (no solo al iniciar sesión),
// así que quitar el permiso a alguien surte efecto al momento.
require __DIR__ . '/comun.php';

function requerir_admin(PDO $pdo): void {
    if (empty($_SESSION['cliente_id']))
        responder(['error' => 'Inicia sesión para entrar al panel.'], 401);

    try {
        $st = $pdo->prepare('SELECT es_admin FROM clientes WHERE id = ?');
        $st->execute([$_SESSION['cliente_id']]);
        $admin = (int) $st->fetchColumn();
    } catch (PDOException $e) {
        responder(['error' => 'No se pudo comprobar el acceso. ¿Has añadido la columna es_admin a la tabla clientes?'], 500);
    }

    if ($admin !== 1)
        responder(['error' => 'No tienes permiso para acceder al panel.'], 403);
}
