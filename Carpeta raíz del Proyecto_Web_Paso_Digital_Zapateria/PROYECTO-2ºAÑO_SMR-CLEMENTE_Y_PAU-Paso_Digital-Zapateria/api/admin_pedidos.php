<?php
// api/admin_pedidos.php · Lista de pedidos de todos los clientes (solo administradores)
require __DIR__ . '/admin_comun.php';
requerir_admin($pdo);

$estados = ['pendiente', 'pagado', 'enviado', 'cancelado'];
$filtro  = $_GET['estado'] ?? '';

$sql = 'SELECT p.id, p.subtotal, p.envio, p.total, p.estado, p.referencia_pago, p.creado_en,
               c.nombre, c.email, c.telefono, c.direccion
        FROM pedidos p JOIN clientes c ON c.id = p.cliente_id';

try {
    if (in_array($filtro, $estados, true)) {
        $st = $pdo->prepare($sql . ' WHERE p.estado = ? ORDER BY p.id DESC LIMIT 200');
        $st->execute([$filtro]);
    } else {
        $st = $pdo->query($sql . ' ORDER BY p.id DESC LIMIT 200');
    }
    $pedidos = $st->fetchAll();

    // Líneas de todos esos pedidos en una sola consulta
    $porPedido = [];
    if ($pedidos) {
        $ids    = array_column($pedidos, 'id');
        $marcas = implode(',', array_fill(0, count($ids), '?'));
        $ln = $pdo->prepare(
            "SELECT l.pedido_id, p.nombre, l.cantidad, l.precio_unitario, l.talla
             FROM pedido_lineas l JOIN productos p ON p.id = l.producto_id
             WHERE l.pedido_id IN ($marcas)"
        );
        $ln->execute($ids);
        foreach ($ln->fetchAll() as $l) {
            $porPedido[$l['pedido_id']][] = [
                'nombre'          => $l['nombre'],
                'cantidad'        => (int) $l['cantidad'],
                'precio_unitario' => (float) $l['precio_unitario'],
                'talla'           => $l['talla'],
            ];
        }
    }

    foreach ($pedidos as &$p) {
        $p['lineas']   = $porPedido[$p['id']] ?? [];
        $p['id']       = (int) $p['id'];
        $p['subtotal'] = (float) $p['subtotal'];
        $p['envio']    = (float) $p['envio'];
        $p['total']    = (float) $p['total'];
    }
    unset($p);
} catch (PDOException $e) {
    responder(['error' => 'No se pudieron cargar los pedidos.'], 500);
}

responder(['pedidos' => $pedidos]);
