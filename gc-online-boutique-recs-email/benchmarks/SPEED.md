# Speed / proof — `gc-online-boutique-recs-email`

**Pair:** Python 3 → Python 3 · **Gateway:** gg 1.5.2 · **Measured:** 2026-12-16 (Europe/Warsaw)

## Machine

See [graftcode/machine.txt](./graftcode/machine.txt) (same box for all lanes).

## Topology flip

| Flip | Wall | Files / LOC |
|---|---:|---:|
| inmemory → remote | **0.147 s** | 0 / 0 |
| remote → inmemory | **0.134 s** | 0 / 0 |
| host `:9080` → `:9180` | **0.144 s** | 0 / 0 |

Raw: [results/topology-flip.json](./results/topology-flip.json).

REST/gRPC config-only flip: **N/A** (new host + URL / stubs).

## Microbench (p50)

Op: `list_recommendations_json` / `POST /recommendations` · warmup 20 · iterations 200 · same cart payload.

| Lane | c=1 p50 | c=4 p50 |
|---|---:|---:|
| Graft remote | **0.210 ms** | **1.295 ms** |
| REST HTTP | **0.301 ms** | **1.267 ms** |
| Graft inmemory | **0.114 ms** | — |

**Ratios (REST p50 / Graft remote p50):** c=1 ≈ **1.44×** (Graft faster); c=4 ≈ **0.98×** (near-parity; REST slightly ahead).

Disclose: loopback microbench; Graft WebSocket vs HTTP; not a claim that Graft always beats REST.

## Glue

Additive ~**1052 LOC** / 14 files — [graftcode/glue-summary.json](./graftcode/glue-summary.json). No reduction claim.
