# Migration notes — Day-3 (Dec 8 cadence) petclinic microservices

## In scope

- **Boundary:** API-gateway-style **customers ↔ visits** aggregation (upstream `CustomersServiceClient` + `VisitsServiceClient` WebClient REST glue).
- **Pair:** Java/JVM → Java/JVM (Maven Grafts).
- **Receivers:** `CustomersReceiverFacade` + `VisitsReceiverFacade` over showcase in-memory stores seeded like petclinic sample data.
- **Caller:** Java aggregator fixture (owner JSON + visits JSON) replacing dual WebClient calls.
- **Fair control:** same façades exposed via JDK `HttpServer` REST (`RestControlHost`) — no Eureka/Config Server required for the proof pack.
- **Public/browser HTTP:** out of scope for this surgical path (keep edge REST conceptually).

## Out of scope

- Full Spring Cloud stack (Eureka, Config Server, Admin, GenAI, Vue UI).
- Dual-path deletion of WebClient from upstream `api-gateway` sources (Graft path is **additive**).
- Claiming fewer total LOC or “replaces all microservice glue.”
- Cross-language Callers (Day-8 matrix covers Java→Node).
- Universal streaming.

## What changed (Graftcode)

| Area | Path |
|---|---|
| Customers Receiver | `src/Graft/customers-receiver/` |
| Visits Receiver | `src/Graft/visits-receiver/` |
| Aggregator caller + benches | `src/Graft/fixtures/java-aggregator-caller/` |
| REST control | `src/Graft/fixtures/rest-control/` |
| Gateway script | `src/Graft/scripts/run-gg-petclinic.sh` |
| Speed / flip results | `benchmarks/SPEED.md` + `src/Graft/benchmarks/results/2026-12-08-petclinic-day3/` |

## Topology flip

| Flip | Result |
|---|---|
| Gateway host `:9080` → `:9180` (config-only `GraftConfig.host`) | Timed — see SPEED.md |
| `inmemory` → remote (same process; Java 21 modules on startup `-cp`) | Timed + verified (kill Gateway → WS fail) |
| REST config-only flip | **N/A** — needs base URL / process change |

## Secrets

- Never commit `GRAFTCODE_PROJECT_KEY` / `HYPERTUBE_KEY` / `hypertube.lic`.
- Stable Maven registry: Project Key feed (`…__graftcode`). Artifact hash suffix comes from Gateway publish — re-copy from `gg` / Vision stdout if republished.
