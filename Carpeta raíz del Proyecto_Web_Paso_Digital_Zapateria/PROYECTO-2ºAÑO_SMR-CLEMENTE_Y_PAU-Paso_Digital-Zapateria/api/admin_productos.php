<?php
// api/admin_productos.php · Lista TODOS los productos, también los desactivados (solo administradores)
require __DIR__ . '/admin_comun.php';
requerir_admin($pdo);

try {
    $productos = $pdo->query(
        'SELECT id, nombre, categoria, precio, emoji, imagen, stock, activo FROM productos ORDER BY categoria, id'
    )->fetchAll();
    foreach ($productos as &$p) {
        $p['id']     = (int) $p['id'];
        $p['precio'] = (float) $p['precio'];
        $p['stock']  = (int) $p['stock'];
        $p['activo'] = (bool) $p['activo'];
    }
    unset($p);
} catch (PDOException $e) {
    responder(['error' => 'No se pudieron cargar los productos.'], 500);
}

responder(['productos' => $productos]);
