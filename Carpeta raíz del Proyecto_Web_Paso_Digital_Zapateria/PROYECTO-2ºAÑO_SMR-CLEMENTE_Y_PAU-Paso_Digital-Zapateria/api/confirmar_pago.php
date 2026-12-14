<?php
// api/confirmar_pago.php · Se llama cuando el cliente vuelve de Stripe.
// Como el hosting gratuito no admite webhooks, es NUESTRO servidor quien le
// pregunta a Stripe si la sesión está realmente pagada. Nunca nos fiamos de lo
// que diga el navegador.
require __DIR__ . '/comun.php';
require __DIR__ . '/stripe.php';
solo_post();

if (empty($_SESSION['cliente_id']))
    responder(['error' => 'Inicia sesión para ver el estado de tu pago.'], 401);
if (!stripe_configurado())
    responder(['error' => 'El pago online todavía no está configurado.'], 503);

$cliente_id = (int) $_SESSION['cliente_id'];
$d          = leer_json();
$session_id = $d['session_id'] ?? '';

if (!preg_match('/^cs_test_[A-Za-z0-9]{10,200}$/', $session_id))
    responder(['error' => 'Identificador de pago no válido.'], 422);

// El pedido debe existir y ser de este cliente
try {
    $st = $pdo->prepare('SELECT id, total, estado FROM pedidos WHERE referencia_pago = ? AND cliente_id = ?');
    $st->execute([$session_id, $cliente_id]);
    $pedido = $st->fetch();
} catch (PDOException $e) {
    responder(['error' => 'No se pudo comprobar el pago.'], 500);
}
if (!$pedido)
    responder(['error' => 'No se ha encontrado ningún pedido para este pago.'], 404);

$pedido_id = (int) $pedido['id'];
$total     = (float) $pedido['total'];

if ($pedido['estado'] === 'pagado')   // ya confirmado antes (p. ej. al recargar la página)
    responder(['estado' => 'pagado', 'pedido_id' => $pedido_id, 'total' => $total]);
if ($pedido['estado'] !== 'pendiente')
    responder(['error' => 'Este pedido está ' . $pedido['estado'] . '.'], 409);

// Preguntar a Stripe
$r = stripe_api('GET', 'checkout/sessions/' . $session_id);
if (!$r['ok'])
    responder(['error' => 'No se pudo consultar a Stripe. Inténtalo de nuevo en unos segundos.'], 502);

$s = $r['datos'];
$coincide = ($s['client_reference_id'] ?? '') === (string) $pedido_id
         && (int) ($s['amount_total'] ?? -1) === (int) round($total * 100)
         && ($s['currency'] ?? '') === 'eur';

if (!$coincide)
    responder(['error' => 'Los datos del pago no coinciden con el pedido.'], 409);

if (($s['payment_status'] ?? '') !== 'paid')
    responder(['estado' => 'pendiente', 'pedido_id' => $pedido_id,
               'mensaje' => 'Stripe todavía no ha confirmado el pago.']);

// Pagado: marcar el pedido y descontar stock (una sola vez)
try {
    $pdo->beginTransaction();

    $st = $pdo->prepare('SELECT estado FROM pedidos WHERE id = ? FOR UPDATE');
    $st->execute([$pedido_id]);
    if ($st->fetchColumn() === 'pendiente') {
        $ls = $pdo->prepare('SELECT producto_id, cantidad FROM pedido_lineas WHERE pedido_id = ?');
        $ls->execute([$pedido_id]);
        // GREATEST(...,0): el stock nunca queda negativo
        $desc = $pdo->prepare('UPDATE productos SET stock = GREATEST(stock - ?, 0) WHERE id = ?');
        foreach ($ls->fetchAll() as $l) {
            $desc->execute([$l['cantidad'], $l['producto_id']]);
        }
        $pdo->prepare("UPDATE pedidos SET estado = 'pagado' WHERE id = ?")->execute([$pedido_id]);
    }

    $pdo->commit();
} catch (PDOException $e) {
    if ($pdo->inTransaction()) $pdo->rollBack();
    responder(['error' => 'El pago es correcto, pero no se pudo registrar el pedido. Contacta con la tienda.'], 500);
}

responder(['estado' => 'pagado', 'pedido_id' => $pedido_id, 'total' => $total]);
