package petclinic.graft.caller;

import graft.maven.org.springframework.samples.petclinic.graft.customers.CustomersReceiverFacade;
import graft.maven.org.springframework.samples.petclinic.graft.visits.VisitsReceiverFacade;

/**
 * Smoke: owner + visits aggregation via Grafts (ApiGateway WebClient substitute).
 * Args: [remote|inmemory] [ownerId]
 */
public final class GraftSmoke {

    public static void main(String[] args) throws Exception {
        String mode = args.length > 0 ? args[0] : "remote";
        int ownerId = args.length > 1 ? Integer.parseInt(args[1]) : 1;
        configure(mode);

        boolean cPing = CustomersReceiverFacade.ping();
        boolean vPing = VisitsReceiverFacade.ping();
        String ownerJson = CustomersReceiverFacade.getOwnerJson(ownerId);
        if (ownerJson == null || ownerJson.isBlank()) {
            throw new IllegalStateException("empty owner json for id=" + ownerId);
        }
        String petIds = CustomersReceiverFacade.getPetIdsCsv(ownerId);
        String visitsJson = VisitsReceiverFacade.getVisitsJsonForPets(petIds);
        boolean petOk = CustomersReceiverFacade.petExists(1);
        int visitId = VisitsReceiverFacade.createVisit(1, "graft-smoke");

        System.out.println("SMOKE_OK mode=" + mode
            + " customersPing=" + cPing
            + " visitsPing=" + vPing
            + " petExists=" + petOk
            + " createVisitId=" + visitId
            + " petIds=" + petIds
            + " ownerLen=" + ownerJson.length()
            + " visitsLen=" + visitsJson.length());
        System.out.println("OWNER_JSON=" + ownerJson);
        System.out.println("VISITS_JSON=" + visitsJson);
        System.exit(0);
    }

    static void configure(String mode) {
        // Java 21+ JVM inmemory requires Receiver classes on the *startup* classpath
        // (see scripts/stage-inmemory-modules.sh). Field host=inmemory is enough then.
        if ("inmemory".equalsIgnoreCase(mode) || "in-memory".equalsIgnoreCase(mode) || "inMemory".equalsIgnoreCase(mode)) {
            graft.maven.customers_receiver.GraftConfig.host = "inmemory";
            graft.maven.customers_receiver.GraftConfig.stateless = true;
            graft.maven.visits_receiver.GraftConfig.host = "inmemory";
            graft.maven.visits_receiver.GraftConfig.stateless = true;
            System.out.println("Configured inmemory (Receiver JARs/modules must be on -cp)");
            return;
        }

        String host = System.getenv().getOrDefault("GRAFT_HOST", "ws://127.0.0.1:9080/ws");
        graft.maven.customers_receiver.GraftConfig.host = host;
        graft.maven.customers_receiver.GraftConfig.stateless = true;
        graft.maven.visits_receiver.GraftConfig.host = host;
        graft.maven.visits_receiver.GraftConfig.stateless = true;
        System.out.println("Configured GraftConfig.host=" + host + " mode=" + mode);
    }
}
