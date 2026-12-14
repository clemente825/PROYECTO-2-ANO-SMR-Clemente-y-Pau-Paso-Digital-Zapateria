<?php
// api/admin_clientes.php · Lista de clientes registrados (solo administradores)
// Contiene datos personales: solo el titular del negocio debería tener acceso (RGPD).
require __DIR__ . '/admin_comun.php';
requerir_admin($pdo);

try {
    $clientes = $pdo->query(
        'SELECT c.id, c.nombre, c.email, c.telefono, c.direccion, c.creado_en, c.es_admin,
                (SELECT COUNT(*) FROM pedidos p WHERE p.cliente_id = c.id) AS n_pedidos
         FROM clientes c ORDER BY c.id DESC LIMIT 500'
    )->fetchAll();
    foreach ($clientes as &$c) {
        $c['id']        = (int) $c['id'];
        $c['es_admin']  = (bool) $c['es_admin'];
        $c['n_pedidos'] = (int) $c['n_pedidos'];
    }
    unset($c);
} catch (PDOException $e) {
    responder(['error' => 'No se pudieron cargar los clientes.'], 500);
}

responder(['clientes' => $clientes]);
