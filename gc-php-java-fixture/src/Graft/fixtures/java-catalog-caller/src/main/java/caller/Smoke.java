package caller;

import graft.packagist.Catalog.CatalogQuoteReceiver;
import graft.packagist.Catalog.Quote;
import graft.packagist.catalog_quote_receiver.GraftConfig;

import java.nio.file.Path;
import java.util.Optional;

final class Smoke {
    private Smoke() {}

    static void run(String mode) {
        configure(mode);
        System.out.println("MODE=" + mode);
        System.out.println("HOST=" + GraftConfig.host);
        System.out.println("MODULE=" + GraftConfig.module);

        String ping = CatalogQuoteReceiver.ping();
        System.out.println("ping => " + ping);
        if (!"pong".equals(ping)) {
            throw new IllegalStateException("SMOKE FAIL: ping");
        }

        if (!CatalogQuoteReceiver.itemExists("widget-a")) {
            throw new IllegalStateException("SMOKE FAIL: itemExists");
        }

        int price = CatalogQuoteReceiver.getPriceCents("widget-a");
        System.out.println("getPriceCents(widget-a) => " + price);
        if (price != 1299) {
            throw new IllegalStateException("SMOKE FAIL: price");
        }

        Optional<Quote> quote = CatalogQuoteReceiver.getQuote("widget-a", 2);
        if (quote.isEmpty()) {
            throw new IllegalStateException("SMOKE FAIL: quote empty");
        }
        Quote q = quote.get();
        System.out.println("getQuote => sku=" + q.getSku() + " total=" + q.getTotalCents() + " " + q.getCurrency());
        if (!"widget-a".equals(q.getSku()) || q.getTotalCents() != 2598 || !"USD".equals(q.getCurrency())) {
            throw new IllegalStateException("SMOKE FAIL: quote DTO");
        }

        String skus = CatalogQuoteReceiver.listSkusCsv();
        System.out.println("listSkusCsv => " + skus);
        if (skus == null || !skus.contains("widget-a")) {
            throw new IllegalStateException("SMOKE FAIL: skus");
        }

        String wide = CatalogQuoteReceiver.getWideCatalogIdString();
        System.out.println("getWideCatalogIdString => " + wide);
        if (wide == null || !wide.chars().allMatch(Character::isDigit)) {
            throw new IllegalStateException("SMOKE FAIL: wide id");
        }

        String missing = CatalogQuoteReceiver.quoteOrError("no-such-sku", 1);
        System.out.println("quoteOrError(no-such-sku) => " + missing);
        if (!"ERR_UNKNOWN_SKU_OR_QTY".equals(missing)) {
            throw new IllegalStateException("SMOKE FAIL: negative path");
        }

        System.out.println("SMOKE OK");
    }

    static void configure(String mode) {
        GraftConfig.stateless = true;
        if ("remote".equals(mode)) {
            GraftConfig.host = env("GRAFT_HOST", "ws://127.0.0.1:9080/ws");
            GraftConfig.module = env("GRAFT_MODULE_ID", "catalog-quote-receiver");
        } else if ("inmemory".equals(mode) || "in-memory".equals(mode)) {
            GraftConfig.host = "inmemory";
            GraftConfig.module = env(
                    "GRAFT_MODULE_PATH",
                    Path.of("").toAbsolutePath().resolve("../../catalog-quote-receiver").normalize().toString());
        } else {
            throw new IllegalArgumentException("Unknown host mode: " + mode);
        }
    }

    private static String env(String key, String fallback) {
        String v = System.getenv(key);
        return (v == null || v.isBlank()) ? fallback : v;
    }
}
