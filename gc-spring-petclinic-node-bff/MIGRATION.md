# Migration notes — Day-8 (Dec 13 cadence) petclinic Node BFF

## In scope

- **Boundary:** Spring Petclinic **customers** service consumed by a **Node.js edge/BFF** Caller (owner JSON + pet ids + petExists).
- **Pair:** Java/JVM → Node.js (Maven Receiver → npm Graft).
- **Receiver:** `CustomersReceiverFacade` over showcase in-memory store (surgical reuse of Day-3 patterns).
- **Caller:** Node BFF fixture (`smoke.mjs` / `bench.mjs` / `flip.mjs`).
- **Fair control:** same façade via JDK `HttpServer` REST; Node caller uses **raw `net.Socket`** HTTP (not `fetch`/`http.request` — see SPEED.md).
- **Numeric hazard:** public surface uses `int` + JSON/string; `getDemoEpochMillisString()` returns Java `long`-width values as **string** for Node (do not `Number(…)`).

## Out of scope

- Full Spring Cloud stack (Eureka, Config Server, Admin, GenAI, Vue UI).
- Visits Receiver / dual-service aggregation (covered by Day-3 Java→Java).
- Deleting upstream WebClient from a full fork (Graft path is **additive**).
- Claiming fewer total LOC or “replaces all microservice glue.”
- Go / unsupported runtimes; universal streaming.

## What changed (Graftcode)

| Area | Path |
|---|---|
| Customers Receiver | `src/Graft/customers-receiver/` |
| Node BFF caller + benches | `src/Graft/fixtures/node-bff-caller/` |
| REST control | `src/Graft/fixtures/rest-control/` |
| Gateway script | `src/Graft/scripts/run-gg-customers.sh` |
| Speed / flip results | `benchmarks/SPEED.md` + `src/Graft/benchmarks/results/2026-12-13-petclinic-node-bff/` |

## Topology flip

| Flip | Result |
|---|---|
| `inmemory` → remote (fresh Node process; config-only) | Timed — see SPEED.md |
| Gateway host `:9080` → `:9180` (`GRAFT_HOST`) | Timed — see SPEED.md |
| REST config-only flip | **N/A** — needs base URL / process change |

## Secrets

- Never commit `GRAFTCODE_PROJECT_KEY` / `HYPERTUBE_KEY` / `hypertube.lic`.
- Stable npm registry: Project Key feed (`…__graftcode`). Artifact hash suffix comes from Gateway publish — re-copy from `gg` / Vision stdout if republished.
- `JAVA_HOME` must be set for Hypertube JVM launcher (Gateway + Node inmemory).
