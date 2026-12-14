<?php
// api/db.example.php · PLANTILLA de la conexión a MySQL (sin datos reales).
//
// Para usarla en el servidor:
//   1. Copia este archivo con el nombre  db.php
//   2. Rellena los cuatro datos con los de tu hosting (sección "MySQL Databases").
//   3. NO subas db.php a GitHub: contiene la contraseña de la base de datos.

$DB_HOST = 'CAMBIAR_HOST';          // p. ej. sqlXXX.infinityfree.com (NO es localhost)
$DB_NAME = 'CAMBIAR_NOMBRE_BD';     // p. ej. if0_12345678_zapateria (con el prefijo)
$DB_USER = 'CAMBIAR_USUARIO';       // p. ej. if0_12345678
$DB_PASS = 'CAMBIAR_PASSWORD';      // la contraseña de tu cuenta de hosting

try {
    $pdo = new PDO(
        "mysql:host=$DB_HOST;dbname=$DB_NAME;charset=utf8mb4",
        $DB_USER,
        $DB_PASS,
        [
            PDO::ATTR_ERRMODE            => PDO::ERRMODE_EXCEPTION,
            PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
            PDO::ATTR_EMULATE_PREPARES   => false,
        ]
    );
} catch (PDOException $e) {
    $DEBUG = false;   // pon true SOLO para diagnosticar y vuelve a false después
    http_response_code(500);
    header('Content-Type: application/json; charset=utf-8');
    $salida = ['error' => 'Error de conexión con la base de datos'];
    if ($DEBUG) $salida['detalle'] = $e->getMessage();
    echo json_encode($salida);
    exit;
}
