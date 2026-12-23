<?php

declare(strict_types=1);

/**
 * Reverse smoke: PHP Caller → Java WarehouseHintReceiver.
 * Usage: php smoke.php [remote|inmemory]
 */

require __DIR__ . '/vendor/autoload.php';

use Graft\Maven\WarehouseHintReceiver\GraftConfig;
use Graft\Maven\warehouse\WarehouseHintReceiver;

$mode = strtolower($argv[1] ?? 'remote');

if ($mode === 'remote') {
    GraftConfig::$host = getenv('GRAFT_HOST') ?: 'ws://127.0.0.1:9180/ws';
    GraftConfig::$module = getenv('GRAFT_MODULE_ID') ?: 'warehouse-hint-receiver';
} elseif ($mode === 'inmemory' || $mode === 'in-memory') {
    GraftConfig::$host = 'inmemory';
    GraftConfig::$module = getenv('GRAFT_MODULE_PATH')
        ?: dirname(__DIR__, 2) . '/warehouse-hint-receiver/target/warehouse-hint-receiver-1.0.0.jar';
} else {
    fwrite(STDERR, "Unknown mode: {$mode}\n");
    exit(1);
}
GraftConfig::$stateless = true;

echo "MODE={$mode}\n";
echo "HOST=" . GraftConfig::$host . "\n";

$ping = WarehouseHintReceiver::ping();
echo "ping => {$ping}\n";
if ($ping !== 'warehouse-ok') {
    fwrite(STDERR, "SMOKE FAIL: ping\n");
    exit(1);
}

$count = WarehouseHintReceiver::binCount();
echo "binCount => {$count}\n";
if ($count !== 3) {
    fwrite(STDERR, "SMOKE FAIL: binCount\n");
    exit(1);
}

$hint = WarehouseHintReceiver::hintForSku('widget-a');
echo "hintForSku(widget-a) => {$hint}\n";
if ($hint !== 'BIN-WIDGET-A') {
    fwrite(STDERR, "SMOKE FAIL: hint\n");
    exit(1);
}

$neg = WarehouseHintReceiver::hintForSku('');
echo "hintForSku('') => {$neg}\n";
if ($neg !== 'ERR_EMPTY_SKU') {
    fwrite(STDERR, "SMOKE FAIL: negative\n");
    exit(1);
}

echo "REVERSE SMOKE OK\n";
