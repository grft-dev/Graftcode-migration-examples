# Speed / topology proof — gc-php-java-fixture (language-coverage fixture, not a migration)

**Measured:** 2026-12-19 Europe/Warsaw  
**Machine:** linux x64 · see [`results/machine.txt`](./results/machine.txt) · Java 21 · gg 1.5.2  
**PHP:** Gateway/Hypertube **8.5.14 ZTS** embed (`/opt/php/8.5/lib/libphp.so`); REST control **8.3.6 NTS** CLI  
**Workload:** `getQuote(sku,qty)` + `getPriceCents(sku)` + `itemExists(sku)` (REST: single `GET /bff/quote` returning the same fields)  
**Fair lane:** Java raw TCP HTTP/1.1

## Latency (p50)

| Lane | c=1 p50 | c=4 p50 | errors |
|---|---:|---:|---:|
| Graft remote | **0.991 ms** | **3.226 ms** | 0 |
| REST raw-socket | **0.363 ms** | **0.973 ms** | 0 |
| Graft inmemory | **0.487 ms** | — | 0 |

**Ratio (baseline faster):** REST ~**2.7×** Graft at c=1 and ~**3.3×** at c=4 on this pack.  
**Do not claim** a Graft latency win here.

Raw JSON: [`results/`](./results/) · mirrors under [`baseline/`](./baseline/) and [`graftcode/`](./graftcode/).

## Topology flips (config-only)

| Flip | Wall | Files | LOC |
|---|---:|---:|---:|
| inmemory → remote | **0.525 s** | 0 | 0 |
| remote → inmemory | **1.196 s** | 0 | 0 |
| Gateway host `:9080` → `:9280` | **0.524 s** | 0 | 0 |

Method: fresh Java process per mode after one compile (includes JVM/Hypertube startup).  
REST config-only flip: **N/A** (new HTTP host + client base URL).

## Reproduce

```bash
export HYPERTUBE_PHP_RUNTIME_PATH=/opt/php/8.5/lib/libphp.so
./src/Graft/scripts/run-gg-catalog.sh          # :9080
GG_PORT=9280 GG_HTTP_PORT=9281 ./src/Graft/scripts/run-gg-catalog.sh
./src/Graft/scripts/run-rest-control.sh
./src/Graft/scripts/run-proof.sh
```
