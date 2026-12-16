# Speed / topology proof — gc-php-node-fixture (language-coverage fixture, not a migration)

**Measured:** 2026-12-16 Europe/Warsaw (UTC ~09:56)  
**Machine:** linux x64 · 4× Xeon · 16003 MiB · Node v22.24.0 · gg 1.5.2  
**PHP:** Gateway/Hypertube **8.5.0 ZTS** embed (`/opt/php/8.5/lib/libphp.so`); REST control **8.3.6 NTS** CLI  
**Workload:** `getQuoteJson(sku,qty)` + `getPriceCents(sku)` + `itemExists(sku)` (REST: single `GET /bff/quote` returning the same fields)  
**Fair lane:** Node raw `net.Socket` HTTP/1.1 (not `fetch` / `http.request` — ~44 ms localhost artifact)

## Latency (p50)

| Lane | c=1 p50 | c=4 p50 | errors |
|---|---:|---:|---:|
| Graft remote | **0.446 ms** | **1.207 ms** | 0 |
| REST raw-socket | **0.212 ms** | **0.575 ms** | 0 |
| Graft inmemory | **0.185 ms** | — | 0 |

**Ratio (baseline faster):** REST ~**2.1×** Graft at c=1 and ~**2.1×** at c=4 on this pack.  
**Do not claim** a Graft latency win here.

Raw JSON: [`results/`](./results/) · mirrors under [`baseline/`](./baseline/) and [`graftcode/`](./graftcode/).

## Topology flips (config-only)

| Flip | Wall | Files | LOC |
|---|---:|---:|---:|
| inmemory → remote | **0.125 s** | 0 | 0 |
| remote → inmemory | **1.169 s** | 0 | 0 |
| Gateway host `:9080` → `:9180` | **0.114 s** | 0 | 0 |

REST config-only flip: **N/A** (new HTTP host + client base URL).

## Reproduce

```bash
# Terminal A — Gateway (ZTS libphp required)
export HYPERTUBE_PHP_RUNTIME_PATH=/opt/php/8.5/lib/libphp.so
./src/Graft/scripts/run-gg-catalog.sh

# Terminal B — REST
./src/Graft/scripts/run-rest-control.sh

# Caller
cd src/Graft/fixtures/node-bff-caller
BENCH_OUT_DIR=../../../../benchmarks/results node bench.mjs remote 1 100
BENCH_OUT_DIR=../../../../benchmarks/results node bench.mjs remote 4 80
BENCH_OUT_DIR=../../../../benchmarks/results node bench.mjs inmemory 1 100
BENCH_OUT_DIR=../../../../benchmarks/results node rest-bench.mjs 1 100
BENCH_OUT_DIR=../../../../benchmarks/results node rest-bench.mjs 4 80
GRAFT_FLIP_HOST_B=ws://127.0.0.1:9180/ws FLIP_OUT_DIR=../../../../benchmarks/results node flip.mjs
```
