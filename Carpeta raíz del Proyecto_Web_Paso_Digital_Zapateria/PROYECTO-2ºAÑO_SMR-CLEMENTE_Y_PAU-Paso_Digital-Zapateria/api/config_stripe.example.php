<?php
// api/config_stripe.example.php · PLANTILLA de la configuración de Stripe (sin claves reales).
//
// Para usarla en el servidor:
//   1. Copia este archivo con el nombre  config_stripe.php
//   2. Pega tu clave secreta de PRUEBAS (empieza por sk_test_).
//   3. NO subas config_stripe.php a GitHub ni compartas la clave con nadie.

const STRIPE_SECRET_KEY = 'sk_test_PEGA_AQUI_TU_CLAVE';

// Dirección de tu web, sin barra final. A ella vuelve el cliente tras pagar.
const URL_BASE = 'https://pasodigital-zapateria.page.gd';
