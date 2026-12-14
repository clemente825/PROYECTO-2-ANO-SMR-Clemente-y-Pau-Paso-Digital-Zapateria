<?php
// api/admin_estado.php · Cambia el estado de un pedido (solo administradores)
// Transiciones permitidas:
//   pendiente -> cancelado   (pedido abandonado, no se llegó a pagar)
//   pagado    -> enviado
// Cancelar un pedido YA PAGADO implica devolver el dinero, y eso se hace
// a mano desde el panel de Stripe, por eso no se ofrece aquí.
require __DIR__ . '/admin_comun.php';
solo_post();
requerir_admin($pdo);

$d         = leer_json();
$pedido_id = (int) ($d['pedido_id'] ?? 0);
$nuevo     = $d['estado'] ?? '';

$permitidas = ['pendiente' => ['cancelado'], 'pagado' => ['enviado']];

try {
    $st = $pdo->prepare('SELECT estado FROM pedidos WHERE id = ?');
    $st->execute([$pedido_id]);
    $actual = $st->fetchColumn();

    if ($actual === false)
        responder(['error' => 'Pedido no encontrado.'], 404);
    if (!in_array($nuevo, $permitidas[$actual] ?? [], true))
        responder(['error' => "No se puede pasar un pedido de «$actual» a «$nuevo»."], 409);

    // El WHERE incluye el estado actual: si alguien lo cambió mientras tanto, no se pisa
    $up = $pdo->prepare('UPDATE pedidos SET estado = ? WHERE id = ? AND estado = ?');
    $up->execute([$nuevo, $pedido_id, $actual]);
    if ($up->rowCount() === 0)
        responder(['error' => 'El pedido ha cambiado mientras tanto. Recarga la lista.'], 409);
} catch (PDOException $e) {
    responder(['error' => 'No se pudo actualizar el pedido.'], 500);
}

responder(['ok' => true, 'estado' => $nuevo]);
