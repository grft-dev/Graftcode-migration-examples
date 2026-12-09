package petclinic.graft.caller;

import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.Locale;
import java.util.concurrent.Callable;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import java.util.concurrent.atomic.AtomicInteger;

/** REST control microbench matching Graft aggregate lane (blocking HTTP). */
public final class RestBench {

    public static void main(String[] args) throws Exception {
        int concurrency = args.length > 0 ? Integer.parseInt(args[0]) : 1;
        int samples = args.length > 1 ? Integer.parseInt(args[1]) : 100;
        int warmup = args.length > 2 ? Integer.parseInt(args[2]) : 20;
        String base = System.getenv().getOrDefault("REST_BASE", "http://127.0.0.1:7070");
        BlockingHttp.ParsedBase b = BlockingHttp.parseBase(base);

        for (int i = 0; i < warmup; i++) {
            once(b, 1 + (i % 6));
        }

        List<Long> latenciesNs = Collections.synchronizedList(new ArrayList<>(samples));
        AtomicInteger errors = new AtomicInteger();
        ExecutorService pool = Executors.newFixedThreadPool(concurrency);
        List<Callable<Void>> tasks = new ArrayList<>();
        for (int i = 0; i < samples; i++) {
            final int ownerId = 1 + (i % 6);
            tasks.add(() -> {
                long t0 = System.nanoTime();
                try {
                    once(b, ownerId);
                    latenciesNs.add(System.nanoTime() - t0);
                } catch (Throwable t) {
                    errors.incrementAndGet();
                    latenciesNs.add(System.nanoTime() - t0);
                }
                return null;
            });
        }
        for (Future<Void> f : pool.invokeAll(tasks)) {
            f.get();
        }
        pool.shutdownNow();

        List<Long> sorted = new ArrayList<>(latenciesNs);
        Collections.sort(sorted);
        double p50 = sorted.get(Math.max(0, (int) Math.ceil(0.50 * sorted.size()) - 1)) / 1_000_000.0;
        double p95 = sorted.get(Math.max(0, (int) Math.ceil(0.95 * sorted.size()) - 1)) / 1_000_000.0;
        double p99 = sorted.get(Math.max(0, (int) Math.ceil(0.99 * sorted.size()) - 1)) / 1_000_000.0;
        System.out.printf(Locale.US,
            "BENCH_OK lane=rest conc=%d n=%d errors=%d p50_ms=%.3f p95_ms=%.3f p99_ms=%.3f%n",
            concurrency, samples, errors.get(), p50, p95, p99);
        System.out.printf(Locale.US,
            "{\"lane\":\"rest\",\"concurrency\":%d,\"n\":%d,\"errors\":%d,\"p50_ms\":%.3f,\"p95_ms\":%.3f,\"p99_ms\":%.3f}%n",
            concurrency, samples, errors.get(), p50, p95, p99);
        System.exit(errors.get() == 0 ? 0 : 2);
    }

    private static void once(BlockingHttp.ParsedBase b, int ownerId) throws Exception {
        String body = BlockingHttp.get(b.host(), b.port(), "/aggregate/owners/" + ownerId);
        if (body == null || body.isBlank()) {
            throw new IllegalStateException("empty body");
        }
    }
}
