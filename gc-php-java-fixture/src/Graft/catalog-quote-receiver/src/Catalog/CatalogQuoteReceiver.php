<?php

declare(strict_types=1);

namespace Catalog;

/**
 * Graft public façade — portable unary ops + Quote DTO.
 * Magic / non-public members are excluded by Graftcode discovery.
 */
final class CatalogQuoteReceiver
{
    public static function ping(): string
    {
        return CatalogStore::ping();
    }

    public static function getPriceCents(string $sku): int
    {
        return CatalogStore::priceCents($sku);
    }

    public static function itemExists(string $sku): bool
    {
        return CatalogStore::exists($sku);
    }

    public static function getQuote(string $sku, int $qty): ?Quote
    {
        return CatalogStore::quote($sku, $qty);
    }

    public static function listSkusCsv(): string
    {
        return CatalogStore::skusCsv();
    }

    public static function getWideCatalogIdString(): string
    {
        return CatalogStore::wideCatalogIdString();
    }

    /**
     * Negative-path helper: unknown SKU yields a stable error code string
     * (native PHP exception types are not a portable contract).
     */
    public static function quoteOrError(string $sku, int $qty): string
    {
        $quote = CatalogStore::quote($sku, $qty);
        if ($quote === null) {
            return 'ERR_UNKNOWN_SKU_OR_QTY';
        }

        return 'OK:' . $quote->totalCents;
    }
}
