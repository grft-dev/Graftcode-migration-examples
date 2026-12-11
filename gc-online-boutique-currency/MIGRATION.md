# Migration notes — Online Boutique currencyservice (Node → .NET)

## Fit

| | |
|---|---|
| Upstream | GoogleCloudPlatform/microservices-demo (Online Boutique) |
| Boundary | `currencyservice` only |
| Pair | **Node.js Receiver → .NET Caller** (rotation day 5; reverse of day-2 cart) |
| License | Apache-2.0 |
| Public HTTP | N/A in this pack (unary Graft + lab controls) |
| Streaming | Not used |
| Deferred | All Go services; full mesh; OTel |

## What we built

1. `CurrencyStore` — same convert/carry arithmetic + ECB rates JSON as upstream `server.js`.
2. `CurrencyReceiver` — portable Graft surface (`string` / `bool` / `number`; list + Money as JSON strings).
3. Gateway host script (`run-gg-currency.sh`) with Project Key stable feed.
4. .NET caller fixture (NuGet `graft.npm.currency-receiver_*`) — smoke / bench / flip.
5. Slim gRPC + REST controls for fair A/B (not full upstream Startup).

## Topology flip

Change `GraftConfig.Host` between `inmemory` and `ws://127.0.0.1:9080/ws` (and optional `:9180`). **0 files.** gRPC/REST need new host + client target — marked N/A for config-only flip.

## Hypertube / inmemory

.NET Caller `host=inmemory` against the Node `.js` module needs docs quick-start sample `HYPERTUBE_KEY` (Portal has **no** such field). First activate writes `hypertube.lic` (gitignored). Project Key ≠ Hypertube.

## Claims gate

**Allowed:** timed same-process flips; remote+inmemory smoke; gRPC/REST microbench with method disclosure; ratios when baseline slower; additive glue; Node→.NET directionality.

**Do not claim:** universal Graft>gRPC/REST; REST win for Graft on this pack; full Boutique; Go; day-2 proves reverse; Portal HYPERTUBE_KEY UI; LOC reduction.
