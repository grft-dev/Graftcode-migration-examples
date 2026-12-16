# Speed & topology proof — in-place currencyservice (2026-12-16)

**When:** 2026-12-16 (Europe/Warsaw)  
**Machine:** see `results/2026-12-16-inplace/machine.txt`  
**Gateway:** Graftcode `gg` 1.5.2  
**Workload:** `convert(USD→EUR, units=100, nanos=0)`; 10 warm-ups discarded; plaintext loopback  

## Lanes

| Lane | What |
|---|---|
| **Graft remote** | Converted `CurrencyService` Receiver under `gg` @ `:9080`; Node Graft npm Caller |
| **gRPC control** | **Ephemeral** upstream `currencyservice` @ pin `c7cb6d5…` (built from `/tmp`, **not** committed) @ `:7000`; `@grpc/grpc-js` client |

No parallel gRPC host is shipped in this folder (boss: no parallel hosts). No committed REST control (not required for honesty vs upstream protocol).

## Latency (same VM)

| Lane | Conc | N | errors | p50 (ms) | p95 (ms) | p99 (ms) |
|---|---:|---:|---:|---:|---:|---:|
| Graft remote | 1 | 100 | 0 | **0.305** | 1.075 | 3.901 |
| gRPC upstream | 1 | 100 | 0 | **0.824** | 1.275 | 1.542 |
| Graft remote | 4 | 80 | 0 | **1.432** | 6.508 | 8.189 |
| gRPC upstream | 4 | 80 | 0 | **2.344** | 2.555 | 2.861 |

Raw: `results/2026-12-16-inplace/`.

### Honest reading

- At **c=1**, Graft remote p50 was lower (~0.31 vs ~0.82 ms) on this run (~**2.7×** as fast as gRPC).
- At **c=4**, Graft p50 still lower (~1.43 vs ~2.34 ms) but p95/p99 are weaker than gRPC — publish the full table; do **not** headline c=1 alone.
- Single machine, unary convert, no TLS/auth/WAN. Do not claim “always faster than gRPC.”

## Topology flip

| Item | Result |
|---|---|
| Mode A | Converted `npm test` (in-process Graft Receiver surface) |
| Mode B | Graft npm Caller → `gg` remote |
| Flip | `GraftConfig.host` / process choice only — **0 files / 0 LOC** |
| Timed | in-process tests ~177 ms wall; remote smoke ~112 ms wall (see `topology-flip.json`) |

## Repro (not committed harness)

1. `./src/currencyservice/scripts/run-gg.sh`
2. `npm install` from Vision `/npm` line; set `GraftConfig.host = ws://127.0.0.1:9080/ws`
3. Control: sparse-checkout upstream pin `src/currencyservice`, `DISABLE_PROFILER=1 PORT=7000 node server.js`, `@grpc/grpc-js` bench
