package caller;

/**
 * Java Caller for the PHP CatalogQuoteReceiver Graft.
 * Generated imports are filled after Maven package install from Vision/gg.
 *
 * Usage: mvn -q exec:java -Dexec.args="smoke remote"
 */
public final class CatalogCaller {
    public static void main(String[] args) throws Exception {
        String mode = args.length > 0 ? args[0] : "smoke";
        String hostMode = args.length > 1 ? args[1] : "remote";
        if ("smoke".equals(mode)) {
            Smoke.run(hostMode);
            return;
        }
        if ("bench".equals(mode)) {
            int concurrency = args.length > 2 ? Integer.parseInt(args[2]) : 1;
            int iterations = args.length > 3 ? Integer.parseInt(args[3]) : 100;
            Bench.run(hostMode, concurrency, iterations);
            return;
        }
        if ("rest-bench".equals(mode)) {
            int concurrency = args.length > 1 ? Integer.parseInt(args[1]) : 1;
            int iterations = args.length > 2 ? Integer.parseInt(args[2]) : 100;
            RestBench.run(concurrency, iterations);
            return;
        }
        if ("flip".equals(mode)) {
            Flip.run();
            return;
        }
        throw new IllegalArgumentException("Unknown mode: " + mode);
    }
}
