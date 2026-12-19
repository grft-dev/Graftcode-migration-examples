package caller;

import graft.packagist.Catalog.CatalogQuoteReceiver;
import graft.packagist.Catalog.Quote;

import java.nio.file.Path;
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.Locale;
import java.util.Optional;
import java.util.concurrent.Callable;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;

final class Bench {
    private Bench() {}

    static void run(String mode, int concurrency, int iterations) throws Exception {
        Smoke.configure(mode);
        for (int i = 0; i < 10; i++) {
            op();
        }
        ExecutorService pool = Executors.newFixedThreadPool(concurrency);
        List<Long> samples = Collections.synchronizedList(new ArrayList<>());
        int per = Math.max(1, iterations / concurrency);
        List<Future<Integer>> futures = new ArrayList<>();
        long t0 = System.nanoTime();
        for (int c = 0; c < concurrency; c++) {
            futures.add(pool.submit((Callable<Integer>) () -> {
                int err = 0;
                for (int i = 0; i < per; i++) {
                    long s = System.nanoTime();
                    try {
                        op();
                    } catch (Exception e) {
                        err++;
                    }
                    samples.add(System.nanoTime() - s);
                }
                return err;
            }));
        }
        int errors = 0;
        for (Future<Integer> f : futures) {
            errors += f.get();
        }
        pool.shutdown();
        long wall = System.nanoTime() - t0;
        List<Long> copy = new ArrayList<>(samples);
        Collections.sort(copy);
        double p50 = RestBench.pct(copy, 0.50) / 1_000_000.0;
        double p90 = RestBench.pct(copy, 0.90) / 1_000_000.0;
        double p99 = RestBench.pct(copy, 0.99) / 1_000_000.0;
        String json = String.format(
                Locale.US,
                "{%n  \"lane\": \"graft-%s\",%n  \"concurrency\": %d,%n  \"n\": %d,%n  \"errors\": %d,%n  \"p50Ms\": %.3f,%n  \"p90Ms\": %.3f,%n  \"p99Ms\": %.3f,%n  \"wallMs\": %.3f%n}%n",
                mode, concurrency, per * concurrency, errors, p50, p90, p99, wall / 1_000_000.0);
        Path outDir = Path.of(System.getenv().getOrDefault("BENCH_OUT_DIR", "benchmarks/results"));
        java.nio.file.Files.createDirectories(outDir);
        java.nio.file.Files.writeString(outDir.resolve("graft-" + mode + "-c" + concurrency + ".json"), json);
        System.out.print(json);
        if (errors != 0) {
            throw new IllegalStateException("bench errors: " + errors);
        }
    }

    private static void op() {
        Optional<Quote> quote = CatalogQuoteReceiver.getQuote("widget-a", 2);
        int price = CatalogQuoteReceiver.getPriceCents("widget-a");
        boolean exists = CatalogQuoteReceiver.itemExists("widget-a");
        if (quote.isEmpty() || quote.get().getTotalCents() != 2598 || price != 1299 || !exists) {
            throw new IllegalStateException("unexpected bench payload");
        }
    }
}
