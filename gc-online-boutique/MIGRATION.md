# Migration notes — Online Boutique cartservice (in-place)

## What was converted (in place)

Pinned upstream tree: `src/cartservice/` @ `c7cb6d5bfd6ea3aed768634ebbcb98cb7a523712`.

| Before (gRPC) | After (Graft) |
|---|---|
| `CartService : CartServiceBase` overrides | `public static` Receiver methods on `CartService` |
| Protobuf `Cart` / `CartItem` on the wire | `CartDto` / `CartItemDto` (`Items` as `CartItemDto[]`) |
| Kestrel + `MapGrpcService` (`Program` / `Startup`) | Hosted by Graftcode Gateway `gg` (DLL publish) |
| `CartServiceTests` via `GrpcChannel` + `CartServiceClient` + TestServer | Same scenarios calling Graft Receiver surface |
| `RedisCartStore` throws `RpcException` | Same store; `InvalidOperationException` (no gRPC dep on converted path) |

**Persistence:** upstream `RedisCartStore` retained (protobuf-on-Redis bytes). Set `REDIS_ADDR` (e.g. `127.0.0.1:6379`).

**Net LOC (cs/csproj/proto, exclude bin/obj):** upstream **953** → converted **770** (−183). Spanner/Alloy sources remain on disk for fidelity; not compiled into the Graft DLL.

This is an **in-place conversion** of the cartservice boundary — not an additive Graft lane beside untouched gRPC.

## Exact files changed

| Path | Change |
|---|---|
| `src/cartservice/src/services/CartService.cs` | gRPC overrides → Graft static methods |
| `src/cartservice/src/services/CartDto.cs` | **new** portable DTOs |
| `src/cartservice/src/CartStoreHost.cs` | **new** Redis/memory bootstrap (Startup intent) |
| `src/cartservice/src/cartservice.csproj` | Sdk.Web → classlib; drop Grpc.AspNetCore; `GrpcServices=None` |
| `src/cartservice/src/cartstore/RedisCartStore.cs` | drop `Grpc.Core` / `RpcException` |
| `src/cartservice/tests/CartServiceTests.cs` | gRPC TestServer client → Graft Receiver calls |
| `src/cartservice/tests/cartservice.tests.csproj` | drop Grpc.Net.Client / TestHost |
| `src/cartservice/src/Program.cs` | **removed** (gRPC host) |
| `src/cartservice/src/Startup.cs` | **removed** (gRPC host) |
| `src/cartservice/src/services/HealthCheckService.cs` | **removed** (gRPC health) |
| `src/cartservice/src/Dockerfile*` | **removed** with gRPC host |

## Out of scope / gap for Michał

- **Go `checkoutservice` / `frontend` cart clients** call cart over gRPC. Go is **not** on the Graft Available runtime matrix, so those real S2S callers cannot be converted today. Documented gap — do **not** invent Node/Go fixtures as substitute callers.
- Spanner / AlloyDB cart backends: left on disk; Redis path is what we smoke and bench.
- Full Boutique rewrite.

## Proof

- Tests: `dotnet test` under `src/cartservice` with `REDIS_ADDR`.
- Speed: [benchmarks/SPEED.md](./benchmarks/SPEED.md) — Graft remote vs ephemeral upstream gRPC; **c=1 and c=4** (c=4 favors gRPC on this run).

## Secrets

Never commit `GRAFTCODE_PROJECT_KEY` / `HYPERTUBE_KEY` / `hypertube.lic`. Portal has no Hypertube key field — docs quick-start sample SDK key for inmemory if needed.
