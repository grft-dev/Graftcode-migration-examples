# Migration notes — Online Boutique currencyservice (in-place)

## What was converted (in place)

Pinned upstream tree: `src/currencyservice/` @ `c7cb6d5bfd6ea3aed768634ebbcb98cb7a523712`.

| Before (gRPC) | After (Graft) |
|---|---|
| `server.js` gRPC handlers `getSupportedCurrencies` / `convert` | `CurrencyService` public static Receiver methods |
| Protobuf `Money` / `GetSupportedCurrenciesResponse` on the wire | `MoneyDto` / `SupportedCurrenciesDto` (class fields + JSDoc `@type`) |
| `@grpc/grpc-js` bind + Health service | Hosted by Graftcode Gateway `gg` (Node package) |
| `client.js` via `CurrencyServiceClient` | Same CHF→EUR smoke calling Graft Receiver surface |
| Upstream `package.json` test stub | `node:test` suite on Graft surface |
| ECB rates JSON + convert/carry arithmetic | **Unchanged** (static JSON fixture — matches upstream intent) |

**Persistence:** upstream currencyservice is an in-memory rates file (not Redis/SQL). Disclosed; not replaced with a fake store.

**Net LOC (js / package.json / proto / Dockerfile / sh / rates JSON; exclude lock, node_modules, .graftcode):** upstream **697** → converted **326** (−371).

This is an **in-place conversion** of the currencyservice boundary — not an additive Graft lane beside untouched gRPC.

## Exact files changed

| Path | Change |
|---|---|
| `src/currencyservice/CurrencyService.js` | **new** (was `server.js` gRPC host → Graft static methods) |
| `src/currencyservice/MoneyDto.js` | **new** portable Money DTO |
| `src/currencyservice/SupportedCurrenciesDto.js` | **new** portable codes DTO |
| `src/currencyservice/client.js` | gRPC client → Graft Receiver smoke |
| `src/currencyservice/tests/currency-service.test.js` | **new** (upstream had no real tests; converts client scenarios) |
| `src/currencyservice/package.json` | drop gRPC/OTel/profiler deps; `npm test` → node:test |
| `src/currencyservice/scripts/run-gg.sh` | **new** Gateway host |
| `src/currencyservice/server.js` | **removed** (gRPC host) |
| `src/currencyservice/proto/**` | **removed** with gRPC host |
| `src/currencyservice/Dockerfile*` / `genproto.sh` | **removed** with gRPC host |
| Additive `src/Graft/**` + thin `upstream/` + control fixtures | **removed** (prior additive pack) |

## Out of scope / gap for Michał

- **Go `checkoutservice` / `frontend` currency clients** call currency over gRPC. Go is **not** on the Graft Available runtime matrix, so those real S2S callers cannot be converted today. Documented gap — do **not** invent .NET/Node fixtures as substitute callers for the sold migration story.
- OTel / Cloud Profiler host wiring removed with the gRPC process (expected).
- Full Boutique rewrite.

## Proof

- Tests: `npm test` under `src/currencyservice`.
- Speed: [benchmarks/SPEED.md](./benchmarks/SPEED.md) — Graft remote vs ephemeral upstream gRPC; **c=1 and c=4**.

## Secrets

Never commit `GRAFTCODE_PROJECT_KEY` / `HYPERTUBE_KEY` / `hypertube.lic`. Portal has no Hypertube key field — docs quick-start sample SDK key for cross-runtime inmemory if needed.
