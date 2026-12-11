# Speed / topology proof — Day-6 `gc-full-stack-fastapi-template`

**Pair:** Python 3 Receiver → Node.js/TypeScript Caller  
**Date:** 2026-12-11 (Europe/Warsaw)  
**Gateway:** Graftcode `gg` 1.5.2  
**Machine:** Linux x86_64 · 4× Intel Xeon · 16 GB · Node v22.24.0 · Python 3.12.3 (see `graftcode/machine.txt`)

## Topology flip (config-only)

Raw: [`results/topology-flip.json`](./results/topology-flip.json)

| Flip | Wall time | Files / LOC touched |
|---|---:|---:|
| inmemory → remote | **0.132 s** | **0 / 0** |
| remote → inmemory | 3.800 s | 0 / 0 |
| Gateway host retarget `:9080` → `:9180` | **0.129 s** | **0 / 0** |

REST/OpenAPI config-only flip: **N/A** — needs new HTTP host + client base URL / OpenAPI client regen.

## Microbench (same op cycle: create → get → list → delete)

Warm-up discarded. Payload: title+description strings. Loopback only. No auth.

| Lane | c | p50 (ms) | p95 (ms) | p99 (ms) | errors |
|---|---:|---:|---:|---:|---:|
| Graft remote (WS) | 1 | **0.846** | 1.761 | 1.948 | 0 |
| REST HTTP (FastAPI control) | 1 | **3.159** | 4.161 | 8.036 | 0 |
| Graft remote (WS) | 4 | **3.004** | 5.148 | 9.057 | 0 |
| REST HTTP (FastAPI control) | 4 | **8.169** | 11.451 | 12.570 | 0 |
| Graft inmemory | 1 | **0.425** | 0.588 | 0.793 | 0 |

### Marketing ratios (baseline slower → multiples)

| Comparison | Ratio (REST p50 / Graft p50) |
|---|---|
| c=1 remote | ~**3.7×** as fast (Graft) |
| c=4 remote | ~**2.7×** as fast (Graft) |

Raw JSON: [`results/`](./results/) · copies under [`graftcode/`](./graftcode/) and [`baseline/`](./baseline/).

### Method limits (do not over-claim)

- Graft remote uses **WebSocket**; REST control uses **HTTP/JSON** — disclose transport difference.
- Shared in-memory item store (no Postgres). Unauthenticated lanes.
- Not a claim that Graft always beats FastAPI/OpenAPI in production or under auth.
