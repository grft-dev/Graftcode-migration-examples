package petclinic.graft.caller;

import graft.maven.org.springframework.samples.petclinic.graft.customers.CustomersReceiverFacade;
import graft.maven.org.springframework.samples.petclinic.graft.visits.VisitsReceiverFacade;

import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.Locale;
import java.util.concurrent.Callable;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import java.util.concurrent.atomic.AtomicInteger;

/**
 * Microbench: aggregate owner+visits (same shape as REST control /aggregate).
 * Args: [remote|inmemory] [concurrency] [samples] [warmup]
 */
public final class GraftBench {

    public static void main(String[] args) throws Exception {
        String mode = args.length > 0 ? args[0] : "remote";
        int concurrency = args.length > 1 ? Integer.parseInt(args[1]) : 1;
        int samples = args.length > 2 ? Integer.parseInt(args[2]) : 100;
        int warmup = args.length > 3 ? Integer.parseInt(args[3]) : 20;
        GraftSmoke.configure(mode);

        // warmup
        for (int i = 0; i < warmup; i++) {
            once(1 + (i % 6));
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
                    once(ownerId);
                    latenciesNs.add(System.nanoTime() - t0);
                } catch (Throwable t) {
                    errors.incrementAndGet();
                    latenciesNs.add(System.nanoTime() - t0);
                }
                return null;
            });
        }
        List<Future<Void>> futures = pool.invokeAll(tasks);
        for (Future<Void> f : futures) {
            f.get();
        }
        pool.shutdownNow();

        List<Long> sorted = new ArrayList<>(latenciesNs);
        Collections.sort(sorted);
        double p50 = ms(percentile(sorted, 0.50));
        double p95 = ms(percentile(sorted, 0.95));
        double p99 = ms(percentile(sorted, 0.99));
        System.out.printf(Locale.US,
            "BENCH_OK lane=graft-%s conc=%d n=%d errors=%d p50_ms=%.3f p95_ms=%.3f p99_ms=%.3f%n",
            mode, concurrency, samples, errors.get(), p50, p95, p99);
        System.out.printf(Locale.US,
            "{\"lane\":\"graft-%s\",\"concurrency\":%d,\"n\":%d,\"errors\":%d,\"p50_ms\":%.3f,\"p95_ms\":%.3f,\"p99_ms\":%.3f}%n",
            mode, concurrency, samples, errors.get(), p50, p95, p99);
        System.exit(errors.get() == 0 ? 0 : 2);
    }

    private static void once(int ownerId) {
        String ownerJson = CustomersReceiverFacade.getOwnerJson(ownerId);
        if (ownerJson == null || ownerJson.isBlank()) {
            throw new IllegalStateException("empty owner");
        }
        String petIds = CustomersReceiverFacade.getPetIdsCsv(ownerId);
        String visits = VisitsReceiverFacade.getVisitsJsonForPets(petIds);
        if (visits == null || visits.isBlank()) {
            throw new IllegalStateException("empty visits");
        }
    }

    private static long percentile(List<Long> sorted, double p) {
        if (sorted.isEmpty()) {
            return 0;
        }
        int idx = (int) Math.ceil(p * sorted.size()) - 1;
        if (idx < 0) {
            idx = 0;
        }
        if (idx >= sorted.size()) {
            idx = sorted.size() - 1;
        }
        return sorted.get(idx);
    }

    private static double ms(long ns) {
        return ns / 1_000_000.0;
    }
}
