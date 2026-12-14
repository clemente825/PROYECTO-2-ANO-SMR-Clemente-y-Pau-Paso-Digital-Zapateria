<?php
// api/crear_checkout.php · Crea el pedido "pendiente" y la sesión de pago de Stripe.
// El navegador solo envía ids, tallas y cantidades; los precios se leen de la base de datos.
require __DIR__ . '/comun.php';
require __DIR__ . '/stripe.php';
solo_post();

if (empty($_SESSION['cliente_id']))
    responder(['error' => 'Debes iniciar sesión para comprar.'], 401);
if (!stripe_configurado())
    responder(['error' => 'El pago online todavía no está configurado.'], 503);

$cliente_id = (int) $_SESSION['cliente_id'];
$d          = leer_json();
$items      = $d['items'] ?? [];

if (!is_array($items) || count($items) === 0 || count($items) > 50)
    responder(['error' => 'El carrito está vacío.'], 422);

// Líneas del pedido: una por producto y talla ("7|42" = producto 7, talla EU 42)
$lineas_pedido = [];
foreach ($items as $it) {
    $id    = (int) ($it['id'] ?? 0);
    $q     = (int) ($it['cantidad'] ?? 0);
    $talla = trim((string) ($it['talla'] ?? ''));
    if ($id <= 0 || $q <= 0 || $q > 20 || strlen($talla) > 5)
        responder(['error' => 'El carrito no es válido.'], 422);
    $k = $id . '|' . $talla;
    if (!isset($lineas_pedido[$k])) $lineas_pedido[$k] = ['id' => $id, 'talla' => $talla, 'q' => 0];
    $lineas_pedido[$k]['q'] += $q;
}

try {
    $ids    = array_values(array_unique(array_column($lineas_pedido, 'id')));
    $marcas = implode(',', array_fill(0, count($ids), '?'));
    $st = $pdo->prepare("SELECT id, nombre, precio, stock, con_talla FROM productos WHERE activo = 1 AND id IN ($marcas)");
    $st->execute($ids);
    $productos = [];
    foreach ($st->fetchAll() as $p) $productos[(int) $p['id']] = $p;

    $st = $pdo->prepare('SELECT email FROM clientes WHERE id = ?');
    $st->execute([$cliente_id]);
    $email = $st->fetchColumn();
} catch (PDOException $e) {
    responder(['error' => 'No se pudo preparar el pedido.'], 500);
}

// Cálculo en céntimos (enteros)
$subtotal_c = 0;
$unidades   = [];   // unidades totales por producto (el stock es por producto, no por talla)
foreach ($lineas_pedido as $l) $unidades[$l['id']] = ($unidades[$l['id']] ?? 0) + $l['q'];

foreach ($lineas_pedido as &$l) {
    $p = $productos[$l['id']] ?? null;
    if (!$p)
        responder(['error' => 'Hay un producto que ya no está disponible.'], 409);

    // con_talla: 0 sin talla, 1 adulto (EU 35-47), 2 bebé (EU 17-26), 3 infantil (EU 27-38), 4 calcetines (P, M, G)
    $rangos = [1 => [35, 47], 2 => [17, 26], 3 => [27, 38]];
    $tipo   = (int) $p['con_talla'];
    if (isset($rangos[$tipo])) {
        [$min, $max] = $rangos[$tipo];
        if (!ctype_digit($l['talla']) || (int) $l['talla'] < $min || (int) $l['talla'] > $max)
            responder(['error' => 'Elige una talla válida para "' . $p['nombre'] . '".'], 422);
    } elseif ($tipo === 4) {
        // Calcetines: solo P (pequeño), M (mediano) o G (grande)
        if (!in_array($l['talla'], ['P', 'M', 'G'], true))
            responder(['error' => 'Elige un tamaño válido para "' . $p['nombre'] . '".'], 422);
    } else {
        $l['talla'] = '';   // productos sin talla: se ignora lo que envíe el navegador
    }
    if ((int) $p['stock'] < $unidades[$l['id']])
        responder(['error' => 'No hay stock suficiente de "' . $p['nombre'] . '".'], 409);

    $subtotal_c += (int) round($p['precio'] * 100) * $l['q'];
}
unset($l);
$envio_c = ($subtotal_c >= 6000) ? 0 : 495;   // envío gratis desde 60 €
$total_c = $subtotal_c + $envio_c;
$euros   = fn(int $c): string => number_format($c / 100, 2, '.', '');

// 1) Guardar el pedido como pendiente
try {
    $pdo->beginTransaction();
    $st = $pdo->prepare('INSERT INTO pedidos (cliente_id, subtotal, envio, total) VALUES (?, ?, ?, ?)');
    $st->execute([$cliente_id, $euros($subtotal_c), $euros($envio_c), $euros($total_c)]);
    $pedido_id = (int) $pdo->lastInsertId();

    $ln = $pdo->prepare('INSERT INTO pedido_lineas (pedido_id, producto_id, cantidad, precio_unitario, talla) VALUES (?, ?, ?, ?, ?)');
    foreach ($lineas_pedido as $l) {
        $ln->execute([$pedido_id, $l['id'], $l['q'], $productos[$l['id']]['precio'], $l['talla'] !== '' ? $l['talla'] : null]);
    }
    $pdo->commit();
} catch (PDOException $e) {
    if ($pdo->inTransaction()) $pdo->rollBack();
    responder(['error' => 'No se pudo crear el pedido. Inténtalo más tarde.'], 500);
}

// 2) Crear la sesión de pago en Stripe
$lineas = [];
$i = 0;
foreach ($lineas_pedido as $l) {
    $p      = $productos[$l['id']];
    $tamanos = ['P' => 'pequeño', 'M' => 'mediano', 'G' => 'grande'];
    $nombre  = $p['nombre'];
    if ($l['talla'] !== '') {
        $nombre .= ctype_digit($l['talla'])
            ? ' (talla EU ' . $l['talla'] . ')'
            : ' (tamaño ' . ($tamanos[$l['talla']] ?? $l['talla']) . ')';
    }
    $lineas[$i++] = [
        'quantity'   => $l['q'],
        'price_data' => [
            'currency'     => 'eur',
            'unit_amount'  => (int) round($p['precio'] * 100),
            'product_data' => ['name' => $nombre],
        ],
    ];
}
if ($envio_c > 0) {
    $lineas[$i] = [
        'quantity'   => 1,
        'price_data' => [
            'currency'     => 'eur',
            'unit_amount'  => $envio_c,
            'product_data' => ['name' => 'Gastos de envío'],
        ],
    ];
}

$r = stripe_api('POST', 'checkout/sessions', [
    'mode'                => 'payment',
    'locale'              => 'es',
    'success_url'         => URL_BASE . '/pago_exito.html?session_id={CHECKOUT_SESSION_ID}',
    'cancel_url'          => URL_BASE . '/tienda.html?cancelado=1',
    'client_reference_id' => (string) $pedido_id,
    'customer_email'      => $email,
    'line_items'          => $lineas,
]);

if (!$r['ok'] || empty($r['datos']['id']) || empty($r['datos']['url'])) {
    $pdo->prepare("UPDATE pedidos SET estado = 'cancelado' WHERE id = ?")->execute([$pedido_id]);
    responder(['error' => 'No se pudo conectar con la pasarela de pago. Inténtalo más tarde.'], 502);
}

// 3) Guardar el id de la sesión de Stripe en el pedido
$pdo->prepare('UPDATE pedidos SET referencia_pago = ? WHERE id = ?')
    ->execute([$r['datos']['id'], $pedido_id]);

responder(['ok' => true, 'pedido_id' => $pedido_id, 'url' => $r['datos']['url']], 201);
