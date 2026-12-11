# Speed / proof pack — gc-online-boutique-currency

Measured **2026-12-11** (Europe/Warsaw) on this agent VM. Pair: **Node.js Receiver → .NET Caller**.

## Machine

See [baseline/machine.txt](./baseline/machine.txt) and [graftcode/machine.txt](./graftcode/machine.txt). Gateway **1.5.2**, Node **22**, .NET **8.0.428**.

## Workload

- Op: convert **100 USD → EUR** (units=100, nanos=0) using upstream ECB-derived `currency_conversion.json`
- Graft: `CurrencyReceiver.ConvertJson`
- gRPC control: slim `CurrencyService.Convert` (same rates/arithmetic; no OTel/profiler)
- REST control: `POST /convert` JSON (same arithmetic)
- Warm-up discarded; concurrency 1 and 4; 200 iterations

## Topology flip

Same-process `GraftConfig.Host` retarget (Hypertube already warm from Mode A). Raw: [results/topology-flip.json](./results/topology-flip.json).

| Flip | Wall | Files / LOC |
|---|---:|---:|
| inmemory → remote | **~2–3 ms** | **0 / 0** |
| remote → inmemory | **~1 ms** | **0 / 0** |
| Gateway host `:9080` → `:9180` | **~1 ms** | **0 / 0** |

gRPC / REST config-only flip: **N/A** — needs new bind / channel target / base URL (documented, not timed as a fake config flip).

## Latency (p50)

| Lane | c=1 | c=4 | Raw |
|---|---:|---:|---|
| Graft remote | **0.290 ms** | **1.226 ms** | [graft-remote-c1.json](./results/graft-remote-c1.json) · [c4](./results/graft-remote-c4.json) |
| gRPC control | 0.599 ms | 1.714 ms | [grpc-c1.json](./results/grpc-c1.json) · [c4](./results/grpc-c4.json) |
| REST control | 0.184 ms | 0.430 ms | [rest-c1.json](./results/rest-c1.json) · [c4](./results/rest-c4.json) |
| Graft inmemory | 0.114 ms | — | [graft-inmemory-c1.json](./results/graft-inmemory-c1.json) |

### Marketing ratios (method-bound)

- Prefer ratios when the **baseline is slower**. Here: Graft remote is ~**2.1× as fast as gRPC** at c=1 and ~**1.4×** at c=4 on this pack.
- REST is **faster than Graft** (~**1.6×** / ~**2.9×** as fast as Graft at c=1 / c=4) — **do not** claim a Graft latency win vs REST.
- Transport differs (Graft WS / inmemory vs gRPC vs HTTP). Loopback only; no auth; static rates.

## Glue

Additive façade inventory: **188 LOC** / 3 files — [graftcode/glue-summary.json](./graftcode/glue-summary.json). Do not claim LOC reduction vs upstream gRPC server.
