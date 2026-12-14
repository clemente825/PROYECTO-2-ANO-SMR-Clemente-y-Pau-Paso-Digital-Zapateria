<?php
// api/mis_pedidos.php · Lista los últimos pedidos del cliente con sesión iniciada
require __DIR__ . '/comun.php';

if (empty($_SESSION['cliente_id']))
    responder(['error' => 'Debes iniciar sesión.'], 401);

try {
    $st = $pdo->prepare(
        'SELECT id, subtotal, envio, total, estado, creado_en
         FROM pedidos WHERE cliente_id = ? ORDER BY id DESC LIMIT 20'
    );
    $st->execute([$_SESSION['cliente_id']]);
    $pedidos = $st->fetchAll();

    $ln = $pdo->prepare(
        'SELECT p.nombre, l.cantidad, l.precio_unitario, l.talla
         FROM pedido_lineas l JOIN productos p ON p.id = l.producto_id
         WHERE l.pedido_id = ?'
    );
    foreach ($pedidos as &$ped) {
        $ln->execute([$ped['id']]);
        $ped['lineas']   = $ln->fetchAll();
        $ped['id']       = (int) $ped['id'];
        $ped['subtotal'] = (float) $ped['subtotal'];
        $ped['envio']    = (float) $ped['envio'];
        $ped['total']    = (float) $ped['total'];
        foreach ($ped['lineas'] as &$l) {
            $l['cantidad']        = (int) $l['cantidad'];
            $l['precio_unitario'] = (float) $l['precio_unitario'];
        }
        unset($l);
    }
    unset($ped);
} catch (PDOException $e) {
    responder(['error' => 'No se pudieron cargar los pedidos.'], 500);
}

responder(['pedidos' => $pedidos]);
