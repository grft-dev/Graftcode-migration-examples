<?php

declare(strict_types=1);

/**
 * Fair REST control — same CatalogQuoteReceiver façade as the Graft path.
 * Built-in PHP server: php -S 127.0.0.1:7070 server.php
 *
 * Routes:
 *   GET /health
 *   GET /bff/quote?sku=widget-a&qty=2
 *   GET /bff/skus
 *   GET /bff/wide-id
 */

$receiverRoot = dirname(__DIR__, 2) . '/catalog-quote-receiver';
require $receiverRoot . '/vendor/autoload.php';

use Catalog\CatalogQuoteReceiver;

$uri = parse_url($_SERVER['REQUEST_URI'] ?? '/', PHP_URL_PATH) ?: '/';
$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';

header('Content-Type: application/json; charset=utf-8');

if ($method !== 'GET') {
    http_response_code(405);
    echo json_encode(['error' => 'method not allowed']);
    return true;
}

if ($uri === '/health') {
    echo json_encode(['ok' => true, 'ping' => CatalogQuoteReceiver::ping()]);
    return true;
}

if ($uri === '/bff/skus') {
    echo json_encode(['skus' => CatalogQuoteReceiver::listSkusCsv()]);
    return true;
}

if ($uri === '/bff/wide-id') {
    echo json_encode(['id' => CatalogQuoteReceiver::getWideCatalogIdString()]);
    return true;
}

if ($uri === '/bff/quote') {
    $sku = isset($_GET['sku']) ? (string) $_GET['sku'] : 'widget-a';
    $qty = isset($_GET['qty']) ? (int) $_GET['qty'] : 2;
    $exists = CatalogQuoteReceiver::itemExists($sku);
    $price = CatalogQuoteReceiver::getPriceCents($sku);
    $quote = CatalogQuoteReceiver::getQuote($sku, $qty);
    echo json_encode([
        'exists' => $exists,
        'priceCents' => $price,
        'quote' => $quote === null ? null : [
            'sku' => $quote->sku,
            'name' => $quote->name,
            'qty' => $quote->qty,
            'unitPriceCents' => $quote->unitPriceCents,
            'totalCents' => $quote->totalCents,
            'currency' => $quote->currency,
        ],
    ], JSON_THROW_ON_ERROR);
    return true;
}

http_response_code(404);
echo json_encode(['error' => 'not found', 'path' => $uri]);
return true;
