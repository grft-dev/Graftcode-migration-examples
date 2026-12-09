# Speed & topology proof — Day-2 cart (.NET → Node)

**When:** 2026-12-07 (Europe/Warsaw); **inmemory closed 2026-12-09**  
**Machine:** Linux x64, 4× Xeon, ~16 GB RAM (see `src/Graft/benchmarks/results/2026-12-07-cart-day2/machine.txt`)  
**Gateway:** Graftcode `gg` 1.5.2  
**Redis:** `127.0.0.1:6379`  
**Workload:** AddItem(1) + Get + EmptyCart per sample; warm-up discarded; plaintext loopback  

## Topology flip (required)

| Lane | Result |
|---|---|
| Node Caller `GRAFT_HOST` `:9080` → `:9180` | **0.143 s** wall; **0 files / 0 LOC**; both smokes OK |
| Node `host=inmemory` (.NET DLL) | **OK** (2026-12-09) — activate with docs **quick-start sample** `HYPERTUBE_KEY` (not Portal Project Key); writes gitignored `hypertube.lic` |
| Node inmemory → remote flip | **0.101 s** wall; **0 files / 0 LOC**; both smokes OK |
| Node remote → inmemory (reverse) | **1.074 s** wall (includes Hypertube/.NET cold bootstrap); 0 files |
| gRPC config-only flip | **N/A** — needs client target + host process (not config-only) |
| gRPC control host cold start + smoke | **~0.78 s** boot + **~0.36 s** smoke (port 7071) |
| Supplemental .NET Caller inmemory→remote | **0.859 s**; 0 files / 0 LOC; both OK |

Raw: [`../src/Graft/benchmarks/results/2026-12-07-cart-day2/topology-flip.json`](../src/Graft/benchmarks/results/2026-12-07-cart-day2/topology-flip.json) · [`../src/Graft/benchmarks/results/2026-12-09-cart-inmemory/`](../src/Graft/benchmarks/results/2026-12-09-cart-inmemory/)

## Latency microbench (same VM / Redis)

Op shape: Add + read cart + Empty. Graft `GetCartJson` returns JSON string from Receiver; gRPC `GetCart` returns protobuf message — disclose as near-equivalent business ops, not byte-identical payloads.

| Lane | Conc | N | errors | p50 (ms) | p95 (ms) | p99 (ms) |
|---|---:|---:|---:|---:|---:|---:|
| Graft remote (Node→.NET via `gg`) | 1 | 100 | 0 | **1.59** | 2.45 | 2.86 |
| gRPC Node → GrpcCartHost | 1 | 100 | 0 | **3.02** | 3.89 | 4.52 |
| Graft remote | 4 | 80 | 0 | **4.34** | 5.73 | 6.54 |
| gRPC Node | 4 | 80 | 0 | **4.41** | 8.67 | 12.40 |

Raw JSON: `src/Graft/benchmarks/results/2026-12-07-cart-day2/` and copies under `benchmarks/graftcode/` + `benchmarks/baseline/`.

### Honest reading

- On **this** loopback microbench at concurrency 1, Graft remote p50 was **lower** than the gRPC control (~1.6 vs ~3.0 ms).
- At concurrency 4, p50 was **about even**; gRPC p95/p99 were higher in this run.
- Do **not** generalize to “Graft is always faster than gRPC” — single machine, unary cart ops only, no TLS, no auth, no WAN.
- Graft path is **additive** beside gRPC; do not claim fewer total LOC.

## Glue inventory (include list)

See [`../src/Graft/glue-include-list.txt`](../src/Graft/glue-include-list.txt) and `glue-summary.json`.

| Bucket | Files | LOC (`wc -l`) |
|---|---:|---:|
| Upstream gRPC service surface (proto + CartService) | 2 | 101 |
| gRPC control host bootstrap | 2 | 61 |
| gRPC Node scripts | 2 | 168 |
| Graft façade + store host | 2 | 176 |
| Graft Node scripts | 3 | 305 |

Domain `RedisCartStore` / `ICartStore` excluded (shared upstream logic).
