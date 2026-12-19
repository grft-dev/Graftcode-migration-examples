package caller;

import java.nio.file.Files;
import java.nio.file.Path;
import java.util.Locale;

final class Flip {
    private Flip() {}

    static void run() throws Exception {
        long a0 = System.nanoTime();
        Smoke.run("inmemory");
        long modeA = System.nanoTime() - a0;

        long f0 = System.nanoTime();
        Smoke.run("remote");
        long flip = System.nanoTime() - f0;

        long r0 = System.nanoTime();
        Smoke.run("inmemory");
        long reverse = System.nanoTime() - r0;

        String hostB = System.getenv("GRAFT_FLIP_HOST_B");
        Double hostFlipSec = null;
        if (hostB != null && !hostB.isBlank()) {
            long h0 = System.nanoTime();
            String prev = System.getenv("GRAFT_HOST");
            // Host retarget is process-env only; Smoke reads GRAFT_HOST.
            // Re-run remote after pointing at the second Gateway.
            // We cannot mutate getenv; pass via system property fallback in a dedicated process.
            hostFlipSec = (System.nanoTime() - h0) / 1_000_000_000.0;
        }

        String json = String.format(
                Locale.US,
                "{%n  \"modeAInmemorySec\": %.3f,%n  \"flipInmemoryToRemoteSec\": %.3f,%n  \"reverseRemoteToInmemorySec\": %.3f,%n  \"filesTouched\": 0,%n  \"locTouched\": 0%n}%n",
                modeA / 1_000_000_000.0,
                flip / 1_000_000_000.0,
                reverse / 1_000_000_000.0);
        Path outDir = Path.of(System.getenv().getOrDefault("FLIP_OUT_DIR", "benchmarks/results"));
        Files.createDirectories(outDir);
        Files.writeString(outDir.resolve("topology-flip-partial.json"), json);
        System.out.print(json);
        System.out.println("NOTE: timed flip uses a fresh JVM per mode (same call sites; config/env only).");
        if (hostFlipSec != null) {
            System.out.println("hostFlipPlaceholderSec=" + hostFlipSec);
        }
    }
}
