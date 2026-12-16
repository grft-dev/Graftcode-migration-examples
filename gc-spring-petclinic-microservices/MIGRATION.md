# Migration notes — Spring Petclinic Microservices (in-place)

## What was converted (in place)

Pinned upstream modules: `spring-petclinic-customers-service` + `spring-petclinic-visits-service` @ `13ada3ceb08d51569ce8a0fbb20f34ca64a6ef8c`.

| Before (REST / Spring MVC) | After (Graft) |
|---|---|
| `OwnerResource` + `PetResource` | `public static` Receiver `Customers` |
| `VisitResource` | `public static` Receiver `Visits` |
| Jackson/`List` response shapes | Portable DTOs (`OwnerDto`, `PetDto`, `PetTypeDto`, `VisitDto`) with **arrays** |
| Spring Boot WebMVC host | Graftcode Gateway `gg` + `CustomersJpaHost` / `VisitsJpaHost` (Spring Data JPA, no WebMVC) |
| `@WebMvcTest` + MockMvc | Same scenarios calling Graft Receiver surface |
| Eureka / Config client / MetricConfig | Removed from converted modules (transport is Graft) |

**Persistence:** upstream Spring Data JPA + HSQLDB (`application-graft.yml`) or `MYSQL_URL` — same schema/data scripts as upstream.

**Net LOC (all `*.java` under customers+visits):** upstream pin **1333** → converted **1240** (**−93**).

This is an **in-place conversion** of the customers/visits REST boundary — not an additive `src/Graft/` lane.

## Exact files changed (high level)

| Path | Change |
|---|---|
| `…/customers/Customers.java` | **new** Graft Receiver (was Owner+Pet REST) |
| `…/customers/CustomersJpaHost.java` | **new** non-web Spring JPA bootstrap for `gg` |
| `…/customers/web/dto/*` | **new** portable DTOs |
| `…/customers/web/*Resource*.java` | **removed** |
| `…/visits/Visits.java` | **new** Graft Receiver (was VisitResource) |
| `…/visits/VisitsJpaHost.java` | **new** non-web Spring JPA bootstrap |
| `…/visits/web/VisitResource.java` | **removed** |
| `PetResourceTest` / `VisitResourceTest` | MockMvc → Graft calls |
| `CustomersJpaTest` | **new** real HSQLDB JPA smoke via host |
| Module POMs | Drop Web/Cloud; shade `*-graft.jar` for GMA (Boot fat hides types) |
| `spring-petclinic-api-gateway/` | **not vendored** — WebClient callers deferred (see gap) |
| Day-3 `src/Graft/` additive pack | **deleted** |

## Out of scope / gap for Michał

1. **API-gateway `CustomersServiceClient` / `VisitsServiceClient` (WebClient)** — real S2S callers. Deferred like Boutique’s Go checkout: converting them needs a working **Java Maven Graft Caller**. On this Project Key feed, Maven Caller URLs return **404** and npm Caller install returned **500** for the published Spring Boot **shade uber-jar** Receivers (~43 MB) even though Vision/`gg` host successfully. Do **not** invent Node callers (sibling #23 aborted for that).
2. **Spring Boot → `gg` packaging** — Boot fat `BOOT-INF` layout is invisible to GMA; thin jars miss JPA deps at runtime; shade uber-jar works locally but appears to break GSMU Caller package publish. Product ask: first-class Spring Data JPA hosting without 43 MB shade / broken Maven feed.
3. Full Spring Cloud stack (Eureka, Config Server, Admin, GenAI, Vue UI).

## Proof

- Tests: `mvn -pl spring-petclinic-customers-service,spring-petclinic-visits-service -am test`
- Host: `gg --runtime java --modules <customers-*-graft.jar>,<visits-*-graft.jar> --types …Customers,…Visits`
- Speed: [benchmarks/SPEED.md](./benchmarks/SPEED.md) — in-proc JPA microbench; **remote Graft Caller lanes N/A** until Maven/npm feed serves these packages

## Secrets

Never commit `GRAFTCODE_PROJECT_KEY` / `HYPERTUBE_KEY` / `hypertube.lic`. Copy Caller coordinates from `gg` / Vision stdout after each republish.
