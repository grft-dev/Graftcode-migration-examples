<?php

declare(strict_types=1);

namespace Catalog;

use PDO;

/**
 * SQLite catalog for the Day-14 PHP → Java fixture.
 * First-party persistence only — not an upstream app database.
 */
final class CatalogStore
{
    private static ?PDO $pdo = null;

    public static function ping(): string
    {
        return 'pong';
    }

    public static function exists(string $sku): bool
    {
        $stmt = self::db()->prepare('SELECT 1 FROM items WHERE sku = :sku');
        $stmt->execute(['sku' => $sku]);

        return $stmt->fetchColumn() !== false;
    }

    public static function priceCents(string $sku): int
    {
        $stmt = self::db()->prepare('SELECT price_cents FROM items WHERE sku = :sku');
        $stmt->execute(['sku' => $sku]);
        $value = $stmt->fetchColumn();
        if ($value === false) {
            return -1;
        }

        return (int) $value;
    }

    public static function quote(string $sku, int $qty): ?Quote
    {
        if ($qty < 1) {
            return null;
        }
        $stmt = self::db()->prepare('SELECT sku, name, price_cents FROM items WHERE sku = :sku');
        $stmt->execute(['sku' => $sku]);
        $row = $stmt->fetch(PDO::FETCH_ASSOC);
        if ($row === false) {
            return null;
        }
        $unit = (int) $row['price_cents'];

        return new Quote(
            (string) $row['sku'],
            (string) $row['name'],
            $qty,
            $unit,
            $unit * $qty,
            'USD',
        );
    }

    public static function skusCsv(): string
    {
        $rows = self::db()->query('SELECT sku FROM items ORDER BY sku')->fetchAll(PDO::FETCH_COLUMN);

        return implode(',', array_map('strval', $rows));
    }

    /**
     * Wide catalog id as digit string — Java long can hold this; still encoded
     * as string so the contract stays portable if a later Caller is JS.
     */
    public static function wideCatalogIdString(): string
    {
        return '9007199254740993';
    }

    private static function db(): PDO
    {
        if (self::$pdo instanceof PDO) {
            return self::$pdo;
        }
        $dir = dirname(__DIR__, 2) . '/data';
        if (!is_dir($dir) && !mkdir($dir, 0775, true) && !is_dir($dir)) {
            throw new \RuntimeException('Cannot create catalog data directory');
        }
        $path = $dir . '/catalog.sqlite';
        $pdo = new PDO('sqlite:' . $path, null, null, [
            PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
        ]);
        $pdo->exec(
            'CREATE TABLE IF NOT EXISTS items (
                sku TEXT PRIMARY KEY,
                name TEXT NOT NULL,
                price_cents INTEGER NOT NULL
            )'
        );
        $count = (int) $pdo->query('SELECT COUNT(*) FROM items')->fetchColumn();
        if ($count === 0) {
            $insert = $pdo->prepare('INSERT INTO items (sku, name, price_cents) VALUES (:sku, :name, :price)');
            foreach (
                [
                    ['widget-a', 'Widget A', 1299],
                    ['widget-b', 'Widget B', 2499],
                    ['gadget-c', 'Gadget C', 4999],
                ] as [$sku, $name, $price]
            ) {
                $insert->execute(['sku' => $sku, 'name' => $name, 'price' => $price]);
            }
        }
        self::$pdo = $pdo;

        return $pdo;
    }
}
