package caller;

import java.io.BufferedReader;
import java.io.InputStreamReader;
import java.io.OutputStream;
import java.net.Socket;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.Locale;
import java.util.concurrent.Callable;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;

/**
 * Fair REST control using a raw TCP HTTP/1.1 client (avoids JDK HttpClient
 * localhost keep-alive artifacts seen on earlier packs).
 */
public final class RestBench {
    private RestBench() {}

    static void run(int concurrency, int iterations) throws Exception {
        String host = System.getenv().getOrDefault("REST_HOST", "127.0.0.1");
        int port = Integer.parseInt(System.getenv().getOrDefault("REST_PORT", "7070"));
        String path = "/bff/quote?sku=widget-a&qty=2";

        // warmup
        for (int i = 0; i < 10; i++) {
            get(host, port, path);
        }

        ExecutorService pool = Executors.newFixedThreadPool(concurrency);
        List<Long> samples = Collections.synchronizedList(new ArrayList<>());
        int errors = 0;
        long t0 = System.nanoTime();
        List<Future<Integer>> futures = new ArrayList<>();
        int per = Math.max(1, iterations / concurrency);
        for (int c = 0; c < concurrency; c++) {
            futures.add(pool.submit((Callable<Integer>) () -> {
                int localErr = 0;
                for (int i = 0; i < per; i++) {
                    long s = System.nanoTime();
                    try {
                        String body = get(host, port, path);
                        if (!body.contains("\"totalCents\":2598") && !body.contains("\"totalCents\": 2598")) {
                            localErr++;
                        }
                    } catch (Exception e) {
                        localErr++;
                    }
                    samples.add(System.nanoTime() - s);
                }
                return localErr;
            }));
        }
        for (Future<Integer> f : futures) {
            errors += f.get();
        }
        pool.shutdown();
        long wallNs = System.nanoTime() - t0;
        writeResult("rest-http-c" + concurrency + ".json", samples, errors, wallNs, concurrency, per * concurrency);
    }

    static String get(String host, int port, String path) throws Exception {
        try (Socket socket = new Socket(host, port)) {
            socket.setTcpNoDelay(true);
            OutputStream out = socket.getOutputStream();
            String req = "GET " + path + " HTTP/1.1\r\nHost: " + host + "\r\nConnection: close\r\n\r\n";
            out.write(req.getBytes(StandardCharsets.US_ASCII));
            out.flush();
            BufferedReader reader = new BufferedReader(new InputStreamReader(socket.getInputStream(), StandardCharsets.UTF_8));
            StringBuilder all = new StringBuilder();
            String line;
            while ((line = reader.readLine()) != null) {
                all.append(line).append('\n');
            }
            return all.toString();
        }
    }

    static void writeResult(String name, List<Long> samplesNs, int errors, long wallNs, int concurrency, int n)
            throws Exception {
        List<Long> copy = new ArrayList<>(samplesNs);
        Collections.sort(copy);
        double p50 = pct(copy, 0.50) / 1_000_000.0;
        double p90 = pct(copy, 0.90) / 1_000_000.0;
        double p99 = pct(copy, 0.99) / 1_000_000.0;
        String json = String.format(
                Locale.US,
                "{%n  \"lane\": \"rest-http\",%n  \"concurrency\": %d,%n  \"n\": %d,%n  \"errors\": %d,%n  \"p50Ms\": %.3f,%n  \"p90Ms\": %.3f,%n  \"p99Ms\": %.3f,%n  \"wallMs\": %.3f%n}%n",
                concurrency, n, errors, p50, p90, p99, wallNs / 1_000_000.0);
        Path outDir = Path.of(System.getenv().getOrDefault("BENCH_OUT_DIR", "benchmarks/results"));
        Files.createDirectories(outDir);
        Files.writeString(outDir.resolve(name), json);
        System.out.print(json);
    }

    static long pct(List<Long> sorted, double p) {
        if (sorted.isEmpty()) {
            return 0;
        }
        int idx = Math.min(sorted.size() - 1, Math.max(0, (int) Math.round((sorted.size() - 1) * p)));
        return sorted.get(idx);
    }
}
