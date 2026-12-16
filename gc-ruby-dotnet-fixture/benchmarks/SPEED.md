# Speed / topology proof — Day-11 `gc-ruby-dotnet-fixture` (language-coverage fixture, not a migration)

**Pair:** Ruby Receiver → .NET Caller  
**Date:** 2026-12-16 (Europe/Warsaw) · cadence label **day 11**  
**Gateway:** Graftcode `gg` 1.5.2  
**Machine:** Linux x86_64 · see `graftcode/machine.txt` · Ruby 3.2.3 · .NET 8.0.428

## Topology flip (config-only)

Raw: [`results/topology-flip.json`](./results/topology-flip.json)

| Flip | Wall time | Files / LOC touched |
|---|---:|---:|
| inmemory → remote | **0.001 s** | **0 / 0** |
| remote → inmemory | ~0 s (sub-ms round) | 0 / 0 |
| Gateway host retarget `:9080` → `:9180` | ~0 s (sub-ms) | **0 / 0** |

REST config-only flip: **N/A** — needs new HTTP host + client base URL.  
gRPC control: **N/A** — fixture uses REST only.

Method: same-process `GraftConfig.Host` retarget with Hypertube warm from Mode A (not cold multi-process spawn).

## Microbench (op: `QuoteTotalCents(SKU-TEA, 2, PL)`)

Warm-up discarded. Loopback only. Shared in-memory catalog/tax (SKU-TEA ×2 in PL → **1107** cents).

| Lane | c | p50 (ms) | p90 (ms) | p99 (ms) |
|---|---:|---:|---:|---:|
| Graft remote (WS) | 1 | **0.138** | 0.153 | 0.392 |
| REST HTTP (WEBrick control) | 1 | **0.321** | 0.479 | 0.650 |
| Graft remote (WS) | 4 | **0.653** | 0.838 | 1.034 |
| REST HTTP (WEBrick control) | 4 | **1.484** | 2.152 | 3.209 |
| Graft inmemory | 1 | **0.064** | 0.085 | 0.365 |

### Marketing ratios (baseline slower → multiples)

| Comparison | Ratio (REST p50 / Graft p50) |
|---|---|
| c=1 remote | ~**2.3×** as fast (Graft) |
| c=4 remote | ~**2.3×** as fast (Graft) |

Raw JSON: [`results/`](./results/) · copies under [`graftcode/`](./graftcode/) and [`baseline/`](./baseline/).

### Method limits (do not over-claim)

- Graft remote uses **WebSocket**; REST control uses **HTTP/JSON** — disclose transport difference.
- Thin in-memory order-pricing fixture (not Bagisto / full storefront).
- Not a claim that Graft always beats REST in production or under auth.
- Glue is **additive** (~572 LOC include list) — no LOC-reduction claim.
- NuGet Graft id `graft.rubygems.order-pricing_ehin4n` — Receiver ecosystem prefix `rubygems`.
