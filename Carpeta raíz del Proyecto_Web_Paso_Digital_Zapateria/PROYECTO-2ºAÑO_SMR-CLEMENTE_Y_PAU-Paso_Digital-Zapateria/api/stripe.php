<?php
// api/stripe.php · Pequeña función para llamar a la API de Stripe con cURL
require __DIR__ . '/config_stripe.php';

function stripe_configurado(): bool {
    return strpos(STRIPE_SECRET_KEY, 'sk_test_') === 0
        && strpos(STRIPE_SECRET_KEY, 'PEGA_AQUI') === false;
}

function stripe_api(string $metodo, string $ruta, array $datos = []): array {
    $ch  = curl_init('https://api.stripe.com/v1/' . $ruta);
    $opc = [
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_TIMEOUT        => 20,
        CURLOPT_USERPWD        => STRIPE_SECRET_KEY . ':',   // autenticación con la clave secreta
    ];
    if ($metodo === 'POST') {
        $opc[CURLOPT_POST]       = true;
        $opc[CURLOPT_POSTFIELDS] = http_build_query($datos);
    }
    curl_setopt_array($ch, $opc);
    $resp   = curl_exec($ch);
    $codigo = (int) curl_getinfo($ch, CURLINFO_HTTP_CODE);
    curl_close($ch);

    if ($resp === false) return ['ok' => false, 'codigo' => 0, 'datos' => []];
    $json = json_decode($resp, true);
    return [
        'ok'     => $codigo >= 200 && $codigo < 300,
        'codigo' => $codigo,
        'datos'  => is_array($json) ? $json : [],
    ];
}
