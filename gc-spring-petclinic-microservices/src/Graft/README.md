# Graft surfaces — Day-3 Petclinic customers ↔ visits

Java/JVM Receivers → Java/JVM Caller. Replaces API-gateway WebClient aggregation.

## Boundaries

### CustomersReceiverFacade

| Method | Notes |
|---|---|
| `getOwnerJson(ownerId) → String` | Owner + pets JSON |
| `getPetIdsCsv(ownerId) → String` | Portable pet-id list |
| `getPetJson(petId) → String` | Single pet JSON |
| `petExists(petId) → boolean` | Validation helper |
| `ping() → boolean` | Liveness |

### VisitsReceiverFacade

| Method | Notes |
|---|---|
| `getVisitsJsonForPets(petIdsCsv) → String` | `{"items":[…]}` |
| `createVisit(petId, description) → int` | New visit id |
| `ping() → boolean` | Liveness |

## Run Gateway

```bash
export PATH="$HOME/.local/bin:$PATH"
# optional: export GRAFTCODE_PROJECT_KEY=…
(cd customers-receiver && mvn -q package)
(cd visits-receiver && mvn -q package)
./scripts/run-gg-petclinic.sh
```

Install Maven Grafts using the coordinates printed by `gg` / Vision (hash suffix may change on republish).

## Topology

```java
graft.maven.customers_receiver.GraftConfig.host = "ws://127.0.0.1:9080/ws";
graft.maven.customers_receiver.GraftConfig.stateless = true;
graft.maven.visits_receiver.GraftConfig.host = "ws://127.0.0.1:9080/ws";
graft.maven.visits_receiver.GraftConfig.stateless = true;
```

Inmemory (Java 21+): stage modules (`./scripts/stage-inmemory-modules.sh`) and put exploded resources + Receiver JARs on the startup `-cp`, then set `host = "inmemory"`.
