package petclinic.graft.caller;
import graft.maven.org.springframework.samples.petclinic.graft.customers.CustomersReceiverFacade;
import graft.maven.org.springframework.samples.petclinic.graft.visits.VisitsReceiverFacade;
public final class VerifyFlipRemote {
  public static void main(String[] args) throws Exception {
    graft.maven.customers_receiver.GraftConfig.host = "inmemory";
    graft.maven.customers_receiver.GraftConfig.stateless = true;
    graft.maven.visits_receiver.GraftConfig.host = "inmemory";
    graft.maven.visits_receiver.GraftConfig.stateless = true;
    System.out.println("inmemory create="+VisitsReceiverFacade.createVisit(1, "local-only-marker"));
    String host = System.getenv().getOrDefault("GRAFT_HOST", "ws://127.0.0.1:9080/ws");
    graft.maven.customers_receiver.GraftConfig.host = host;
    graft.maven.visits_receiver.GraftConfig.host = host;
    System.out.println("after host field set to "+host);
    // If still inmemory, createVisit keeps working when gg is down.
    // Caller will pause for external gg kill.
    if (args.length > 0 && args[0].equals("wait")) {
      System.out.println("WAIT_FOR_GG_KILL");
      Thread.sleep(8000);
    }
    try {
      boolean p = CustomersReceiverFacade.ping();
      System.out.println("post_kill_ping="+p);
      System.out.println("STILL_WORKS_LIKELY_INMEMORY");
      System.exit(2);
    } catch (Throwable t) {
      System.out.println("post_kill_failed_as_expected err="+t.getClass().getSimpleName()+": "+t.getMessage());
      System.out.println("FLIP_VERIFIED_REMOTE");
      System.exit(0);
    }
  }
}
