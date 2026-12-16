<?php

declare(strict_types=1);

namespace Catalog;

/**
 * Graft public façade — portable unary ops only (string/bool/int/JSON string).
 * Magic / non-public members are excluded by Graftcode discovery.
 */
final class CatalogQuoteReceiver
{
    public static function ping(): string
    {
        return 'pong';
    }

    public static function getPriceCents(string $sku): int
    {
        return CatalogStore::priceCents($sku);
    }

    public static function itemExists(string $sku): bool
    {
        return CatalogStore::exists($sku);
    }

    public static function getQuoteJson(string $sku, int $qty): string
    {
        return CatalogStore::quoteJson($sku, $qty);
    }

    public static function listSkusCsv(): string
    {
        return CatalogStore::skusCsv();
    }

    public static function getWideCatalogIdString(): string
    {
        return CatalogStore::wideCatalogIdString();
    }
}
