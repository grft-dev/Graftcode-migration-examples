package petclinic.graft.caller;

import graft.maven.org.springframework.samples.petclinic.graft.customers.CustomersReceiverFacade;
import graft.maven.org.springframework.samples.petclinic.graft.visits.VisitsReceiverFacade;

/** Timed inmemory → remote flip (same process). Requires receiver modules on startup -cp. */
public final class InMemRemoteFlip {
  public static void main(String[] args) {
    graft.maven.customers_receiver.GraftConfig.host = "inmemory";
    graft.maven.customers_receiver.GraftConfig.stateless = true;
    graft.maven.visits_receiver.GraftConfig.host = "inmemory";
    graft.maven.visits_receiver.GraftConfig.stateless = true;
    smoke("inmemory");

    long t0 = System.nanoTime();
    String host = System.getenv().getOrDefault("GRAFT_HOST", "ws://127.0.0.1:9080/ws");
    // Attempt config-only retarget after init
    graft.maven.customers_receiver.GraftConfig.host = host;
    graft.maven.visits_receiver.GraftConfig.host = host;
    try {
      smoke("remote");
      double ms = (System.nanoTime() - t0) / 1_000_000.0;
      System.out.printf(java.util.Locale.US,
        "FLIP_OK from=inmemory to=remote wall_ms=%.3f files=0 loc=0 note=same-process-host-field%n", ms);
      System.out.printf(java.util.Locale.US,
        "{\"from\":\"inmemory\",\"to\":\"remote\",\"wall_ms\":%.3f,\"files\":0,\"loc\":0}%n", ms);
      System.exit(0);
    } catch (Throwable t) {
      double ms = (System.nanoTime() - t0) / 1_000_000.0;
      System.out.println("FLIP_SAME_PROCESS_FAIL after_ms=" + ms + " err=" + t);
      System.out.println("FALLBACK: measure process-restart flip externally");
      System.exit(3);
    }
  }

  static void smoke(String label) {
    boolean ok = CustomersReceiverFacade.ping() && VisitsReceiverFacade.ping();
    String owner = CustomersReceiverFacade.getOwnerJson(1);
    if (!ok || owner == null || owner.isBlank()) throw new IllegalStateException("smoke fail " + label);
    System.out.println("smoke_" + label + "_ok");
  }
}
