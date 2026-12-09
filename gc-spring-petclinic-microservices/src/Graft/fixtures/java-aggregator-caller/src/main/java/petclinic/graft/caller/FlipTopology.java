package petclinic.graft.caller;

import graft.maven.org.springframework.samples.petclinic.graft.customers.CustomersReceiverFacade;
import graft.maven.org.springframework.samples.petclinic.graft.visits.VisitsReceiverFacade;

/**
 * Timed topology flip: config-only host change between two Gateway endpoints
 * or between inmemory ↔ remote. Counts files/LOC changed for the flip itself (= 0).
 *
 * Args: fromMode toMode
 *   fromMode/toMode: remote[:port] | inmemory
 * Env: GRAFT_HOST_A (default ws://127.0.0.1:9080/ws), GRAFT_HOST_B (default ws://127.0.0.1:9180/ws)
 */
public final class FlipTopology {

    public static void main(String[] args) throws Exception {
        String from = args.length > 0 ? args[0] : "remote:9080";
        String to = args.length > 1 ? args[1] : "remote:9180";

        apply(from);
        smoke("before");

        long t0 = System.nanoTime();
        apply(to);
        smoke("after");
        double wallMs = (System.nanoTime() - t0) / 1_000_000.0;

        System.out.printf(
            java.util.Locale.US,
            "FLIP_OK from=%s to=%s wall_ms=%.3f files=0 loc=0%n",
            from, to, wallMs);
        System.out.printf(
            java.util.Locale.US,
            "{\"from\":%s,\"to\":%s,\"wall_ms\":%.3f,\"files\":0,\"loc\":0}%n",
            jsonStr(from), jsonStr(to), wallMs);
        System.exit(0);
    }

    private static void apply(String mode) {
        if (mode.startsWith("remote")) {
            String host = System.getenv().getOrDefault("GRAFT_HOST_A", "ws://127.0.0.1:9080/ws");
            if (mode.contains(":9180") || mode.endsWith("B")) {
                host = System.getenv().getOrDefault("GRAFT_HOST_B", "ws://127.0.0.1:9180/ws");
            } else if (mode.contains(":")) {
                String[] parts = mode.split(":");
                if (parts.length >= 2) {
                    host = "ws://127.0.0.1:" + parts[1] + "/ws";
                }
            }
            graft.maven.customers_receiver.GraftConfig.host = host;
            graft.maven.visits_receiver.GraftConfig.host = host;
            graft.maven.customers_receiver.GraftConfig.stateless = true;
            graft.maven.visits_receiver.GraftConfig.stateless = true;
            System.out.println("apply remote host=" + host);
        } else {
            // Java 21+: Receiver modules must already be on startup -cp (stage-inmemory-modules.sh).
            graft.maven.customers_receiver.GraftConfig.host = "inmemory";
            graft.maven.customers_receiver.GraftConfig.stateless = true;
            graft.maven.visits_receiver.GraftConfig.host = "inmemory";
            graft.maven.visits_receiver.GraftConfig.stateless = true;
            System.out.println("apply inmemory (modules must be on -cp)");
        }
    }

    private static void smoke(String label) {
        boolean ok = CustomersReceiverFacade.ping() && VisitsReceiverFacade.ping();
        String owner = CustomersReceiverFacade.getOwnerJson(1);
        String visits = VisitsReceiverFacade.getVisitsJsonForPets(CustomersReceiverFacade.getPetIdsCsv(1));
        if (!ok || owner == null || owner.isBlank() || visits == null || visits.isBlank()) {
            throw new IllegalStateException("smoke failed at " + label);
        }
        System.out.println("smoke_" + label + "_ok ownerLen=" + owner.length());
    }

    private static String jsonStr(String s) {
        return "\"" + s.replace("\"", "\\\"") + "\"";
    }
}
