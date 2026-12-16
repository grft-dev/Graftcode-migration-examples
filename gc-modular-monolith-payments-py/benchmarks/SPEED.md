# Speed / topology proof — Day-7 `gc-modular-monolith-payments-py`

**Pair:** .NET Receiver → Python 3 Caller  
**Date:** 2026-12-16 (Europe/Warsaw) · cadence label **2026-12-12 / day 7**  
**Gateway:** Graftcode `gg` 1.5.5  
**Machine:** Linux x86_64 · see `graftcode/machine.txt` · Python 3.12 · .NET 8.0.428

## Topology flip (config-only)

Raw: [`results/topology-flip.json`](./results/topology-flip.json)

| Flip | Wall time | Files / LOC touched |
|---|---:|---:|
| inmemory → remote | **0.169 s** | **0 / 0** |
| remote → inmemory | 1.121 s | 0 / 0 |
| Gateway host retarget `:9080` → `:9180` | **0.182 s** | **0 / 0** |

REST config-only flip: **N/A** — needs new HTTP host + client base URL.

## Microbench (op: `BuySubscription(Month, PL, 60, PLN)`)

Warm-up discarded. Loopback only. Shared in-memory payments semantics (no SQL).

| Lane | c | p50 (ms) | p95 (ms) | p99 (ms) | errors |
|---|---:|---:|---:|---:|---:|
| Graft remote (WS) | 1 | **0.191** | 0.309 | 0.394 | 0 |
| REST HTTP (stdlib control) | 1 | **0.334** | 0.484 | 0.533 | 0 |
| Graft remote (WS) | 4 | **1.334** | 1.997 | 4.102 | 0 |
| REST HTTP (stdlib control) | 4 | **1.418** | 2.072 | 2.574 | 0 |
| Graft inmemory | 1 | **0.098** | 0.165 | 0.192 | 0 |

### Marketing ratios (baseline slower → multiples)

| Comparison | Ratio (REST p50 / Graft p50) |
|---|---|
| c=1 remote | ~**1.75×** as fast (Graft) |
| c=4 remote | ~**1.06×** as fast (Graft) — marginal; treat as near-parity |

Raw JSON: [`results/`](./results/) · copies under [`graftcode/`](./graftcode/) and [`baseline/`](./baseline/).

### Method limits (do not over-claim)

- Graft remote uses **WebSocket**; REST control uses **HTTP/JSON** — disclose transport difference.
- Thin in-memory Payments store (not the full SQL-backed day-1 monolith).
- Not a claim that Graft always beats REST in production or under auth.
- Glue is **additive** (~1058 LOC include list) — no LOC-reduction claim.
