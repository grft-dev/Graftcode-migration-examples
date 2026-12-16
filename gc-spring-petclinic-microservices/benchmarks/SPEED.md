# Speed & topology proof — petclinic microservices in-place (2026-12-16)

**Date:** 2026-12-16 Europe/Warsaw  
**Gateway:** Graftcode `gg` 1.5.2 · Vision `http://localhost:9080`  
**Modules:** `customers-receiver` + `visits-receiver` shade `*-graft.jar` (Spring Data JPA)

## Topology flip

| Lane | Result |
|---|---|
| Java Caller Gateway host retarget | **N/A** — Project Key **Maven Caller 404** / **npm 500** for these published packages; cannot install Caller to set `GraftConfig.host` |
| `inmemory` → remote | **N/A** — same Caller feed blocker |
| REST config-only flip | **N/A** — WebMVC removed from converted path; fair REST control would reintroduce dual-path |

## Latency microbench (honest)

| Lane | Conc | N | p50 (ms) | p95 (ms) | p99 (ms) | Notes |
|---|---:|---:|---:|---:|---:|---|
| Graft **in-proc** JPA `Customers.findOwner(1)` | 1 | 100 | **1.042** | 1.302 | 8.868 | Same JVM as Receiver; HSQLDB graft profile |
| Graft **remote** Java→Java via `gg` | — | — | — | — | — | **Blocked** — Caller packages not installable |
| Upstream REST control | — | — | — | — | — | **Not run** — would require dual-hosting WebMVC beside Graft |

Raw: [`results/2026-12-16-inplace/graft-inproc-jpa.json`](./results/2026-12-16-inplace/graft-inproc-jpa.json)

### Do not claim

- Graft faster than REST on this showcase (no fair remote A/B this run)
- Config-only topology flip timings (Caller feed blocked)
- Day-3 additive pack numbers — that path was deleted

## Glue / LOC

| Bucket | LOC (`wc -l` `*.java`) |
|---|---:|
| Upstream pin customers+visits | **1333** |
| Converted customers+visits | **1240** (**−93**) |
