<?php
// api/productos.php · Devuelve el catálogo en JSON
// Usa los mismos nombres de campo que tienda.js (id, n, c, p, e, i):
//   n = nombre, c = categoría, p = precio, e = emoji, i = imagen (ruta, o null)

require __DIR__ . '/db.php';

header('Content-Type: application/json; charset=utf-8');

try {
    try {
        $sql = 'SELECT id, nombre AS n, categoria AS c, precio AS p, emoji AS e, imagen AS i, con_talla AS t
                FROM productos WHERE activo = 1 ORDER BY categoria, id';
        $productos = $pdo->query($sql)->fetchAll();
    } catch (PDOException $e) {
        // Si todavía no se ha añadido la columna "imagen", la tienda sigue funcionando con emojis
        $sql = 'SELECT id, nombre AS n, categoria AS c, precio AS p, emoji AS e, NULL AS i, 0 AS t
                FROM productos WHERE activo = 1 ORDER BY categoria, id';
        $productos = $pdo->query($sql)->fetchAll();
    }

    // MySQL devuelve los números como texto: los convertimos
    foreach ($productos as &$prod) {
        $prod['id'] = (int) $prod['id'];
        $prod['p']  = (float) $prod['p'];
        $prod['t']  = (int) $prod['t'];
    }
    unset($prod);

    echo json_encode($productos, JSON_UNESCAPED_UNICODE);
} catch (PDOException $e) {
    http_response_code(500);
    echo json_encode(['error' => 'No se pudo cargar el catálogo']);
}
