<?php
// api/admin_producto_guardar.php · Crea o edita un producto (solo administradores)
// Los productos no se borran: se desactivan (activo = 0), porque los pedidos antiguos
// siguen apuntando a ellos. Cambiar el precio solo afecta a pedidos futuros.
require __DIR__ . '/admin_comun.php';
solo_post();
requerir_admin($pdo);

$d         = leer_json();
$id        = (int) ($d['id'] ?? 0);
$nombre    = trim($d['nombre'] ?? '');
$categoria = trim($d['categoria'] ?? '');
$emoji     = trim($d['emoji'] ?? '');
$imagen    = trim($d['imagen'] ?? '');
$activo    = !empty($d['activo']) ? 1 : 0;

$precio_txt = str_replace(',', '.', (string) ($d['precio'] ?? ''));
$stock_txt  = (string) ($d['stock'] ?? '');

if (mb_strlen($nombre) < 2 || mb_strlen($nombre) > 150)
    responder(['error' => 'El nombre debe tener entre 2 y 150 caracteres.'], 422);
if (mb_strlen($categoria) < 2 || mb_strlen($categoria) > 50)
    responder(['error' => 'La categoría debe tener entre 2 y 50 caracteres.'], 422);
if (!is_numeric($precio_txt) || (float) $precio_txt < 0.01 || (float) $precio_txt > 9999.99)
    responder(['error' => 'El precio debe estar entre 0,01 y 9999,99.'], 422);
if (!ctype_digit($stock_txt) || (int) $stock_txt > 100000)
    responder(['error' => 'El stock debe ser un número entero (0 o más).'], 422);
if ($imagen !== '' && !preg_match('#^img/productos/[a-z0-9._-]{1,100}\.(jpg|jpeg|png|webp)$#i', $imagen))
    responder(['error' => 'La imagen debe tener la forma img/productos/nombre.jpg (jpg, png o webp).'], 422);
if (strlen($emoji) > 16)
    responder(['error' => 'El icono es demasiado largo (usa un solo emoji).'], 422);

$precio = number_format((float) $precio_txt, 2, '.', '');
$stock  = (int) $stock_txt;

try {
    if ($id > 0) {
        $st = $pdo->prepare('SELECT COUNT(*) FROM productos WHERE id = ?');
        $st->execute([$id]);
        if ((int) $st->fetchColumn() === 0)
            responder(['error' => 'Producto no encontrado.'], 404);

        $pdo->prepare(
            'UPDATE productos SET nombre = ?, categoria = ?, precio = ?, emoji = ?, imagen = ?, stock = ?, activo = ? WHERE id = ?'
        )->execute([$nombre, $categoria, $precio, $emoji !== '' ? $emoji : null, $imagen !== '' ? $imagen : null, $stock, $activo, $id]);
    } else {
        $pdo->prepare(
            'INSERT INTO productos (nombre, categoria, precio, emoji, imagen, stock, activo) VALUES (?, ?, ?, ?, ?, ?, ?)'
        )->execute([$nombre, $categoria, $precio, $emoji !== '' ? $emoji : null, $imagen !== '' ? $imagen : null, $stock, $activo]);
        $id = (int) $pdo->lastInsertId();
    }
} catch (PDOException $e) {
    responder(['error' => 'No se pudo guardar el producto.'], 500);
}

responder(['ok' => true, 'id' => $id]);
