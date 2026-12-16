<?php

declare(strict_types=1);

namespace Catalog;

/**
 * In-memory catalog for the Day-10 PHP → Node fixture.
 * Portable surface only — no maps/collections on the Graft public API.
 */
final class CatalogStore
{
    /** @var array<string, array{name: string, priceCents: int}> */
    private static array $items = [
        'widget-a' => ['name' => 'Widget A', 'priceCents' => 1299],
        'widget-b' => ['name' => 'Widget B', 'priceCents' => 2499],
        'gadget-c' => ['name' => 'Gadget C', 'priceCents' => 4999],
    ];

    public static function exists(string $sku): bool
    {
        return isset(self::$items[$sku]);
    }

    public static function priceCents(string $sku): int
    {
        if (!isset(self::$items[$sku])) {
            return -1;
        }

        return self::$items[$sku]['priceCents'];
    }

    public static function quoteJson(string $sku, int $qty): string
    {
        if ($qty < 1) {
            return '';
        }
        if (!isset(self::$items[$sku])) {
            return '';
        }
        $item = self::$items[$sku];
        $unit = $item['priceCents'];
        $payload = [
            'sku' => $sku,
            'name' => $item['name'],
            'qty' => $qty,
            'unitPriceCents' => $unit,
            'totalCents' => $unit * $qty,
            'currency' => 'USD',
        ];

        return json_encode($payload, JSON_THROW_ON_ERROR);
    }

    public static function skusCsv(): string
    {
        return implode(',', array_keys(self::$items));
    }

    /**
     * Wide catalog id as digit string — keep as string on JS Callers
     * (do not coerce with Number() above 2^53−1).
     */
    public static function wideCatalogIdString(): string
    {
        // Intentionally above Number.MAX_SAFE_INTEGER when parsed as JS number.
        return '9007199254740993';
    }
}
