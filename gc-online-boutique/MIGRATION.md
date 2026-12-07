# Migration notes — Day-2 Online Boutique cart (.NET → Node)

## In scope

- **Boundary:** Online Boutique `cartservice` unary ops — `AddItem`, `GetCart`/`GetCartJson`, `EmptyCart`, `Ping`/`GetItemCount`.
- **Receiver:** .NET 10 `CartReceiverFacade` over upstream `RedisCartStore` (protobuf-on-Redis bytes, same as gRPC path) + real Redis when `REDIS_ADDR` is set.
- **Caller (primary):** Node.js 22+ installs generated npm Graft; topology via `GraftConfig.host` / `GRAFT_HOST`.
- **Control lane:** Slim gRPC host (`fixtures/grpc-cart-host`) + Node `@grpc/grpc-js` client for fair A/B on the same Redis/machine.
- **Language pair:** .NET Receiver → Node Caller (day-2 rotation). Direction reverse is **not** proven here.

## Out of scope

- Go Boutique services (frontend, checkout, catalog, shipping, …).
- Replacing browser/public HTTP (Boutique frontend stays as upstream designs it).
- Claiming full Online Boutique rewrite.
- Node `host=inmemory` loading the .NET DLL — **attempted; failed** without `HYPERTUBE_KEY`. Re-tested with Portal Project Key + stable `…__graftcode` registry: **remote OK**; inmemory still activation-rejected. Docs: Project Key ≠ Hypertube license.
- Dual-path deletion of gRPC (Graft path is **additive**).
- Streaming / duplex.

## What changed (Graftcode)

| Area | Path |
|---|---|
| Receiver + host | `src/Graft/CartReceiver/` |
| Gateway script | `src/Graft/scripts/run-gg-cart.sh` |
| Node Caller fixtures | `src/Graft/fixtures/node-cart-caller/` |
| gRPC control host | `src/Graft/fixtures/grpc-cart-host/` |
| gRPC Node control | `src/Graft/fixtures/grpc-node-control/` |
| Glue include list | `src/Graft/glue-include-list.txt` |
| Speed / flip results | `benchmarks/SPEED.md` + `src/Graft/benchmarks/results/2026-12-07-cart-day2/` |

## Portable surface (.NET → Node)

Public Graft methods use `string` / `int` / `bool` only. Cart contents return as **JSON string** (`GetCartJson`) to avoid unsupported map/`List` public-surface shapes. No `long`/`decimal` on the wire (JS `number` hazard).

## Secrets

- Never commit `GRAFTCODE_PROJECT_KEY` / `GC_PROJECT_KEY`.
- Free `__free` registry id **churns** on Gateway restart — re-read Vision / `gg` stdout for `npm install --registry …`.
- Redis: `REDIS_ADDR=127.0.0.1:6379` (local).

## Topology flip (measured)

See [benchmarks/SPEED.md](./benchmarks/SPEED.md) and `topology-flip.json`.

- **Node Caller:** config-only host flip between two local Gateways (`:9080` → `:9180`): **~0.143 s**, **0 files / 0 LOC**.
- **Node inmemory:** failed — needs `HYPERTUBE_KEY` (Project Key re-test did not unlock it).
- **gRPC control flip:** N/A as config-only — needs client target + host deploy (cold start of control host ~0.78 s measured separately).
- **Supplemental:** .NET Graft Caller inmemory↔remote on the same Receiver succeeds (config-only); proves Receiver loads in-process when Caller runtime matches.
