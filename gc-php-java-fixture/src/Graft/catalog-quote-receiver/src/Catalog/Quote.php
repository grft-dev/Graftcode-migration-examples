<?php

declare(strict_types=1);

namespace Catalog;

/**
 * Portable quote DTO — public scalar fields only (no maps/collections).
 */
final class Quote
{
    public function __construct(
        public string $sku,
        public string $name,
        public int $qty,
        public int $unitPriceCents,
        public int $totalCents,
        public string $currency,
    ) {
    }
}
