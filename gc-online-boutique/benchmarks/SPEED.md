# Speed & topology proof — in-place cartservice (2026-12-16)

**When:** 2026-12-16 (Europe/Warsaw)  
**Machine:** see `results/2026-12-16-inplace/machine.txt`  
**Gateway:** Graftcode `gg` 1.5.2  
**Redis:** `127.0.0.1:6379` (same for both lanes)  
**Workload:** AddItem(1) + GetCart + EmptyCart per sample; 10 warm-ups discarded; plaintext loopback  

## Lanes

| Lane | What |
|---|---|
| **Graft remote** | Converted `cartservice` Receiver under `gg` @ `:9080`; .NET Graft NuGet Caller |
| **gRPC control** | **Ephemeral** upstream `cartservice` @ pin `c7cb6d5…` (built from `/tmp`, **not** committed) @ `:7070`; .NET `Grpc.Net.Client` |

No parallel gRPC host is shipped in this folder (boss: no parallel hosts).

## Latency (same VM / Redis)

| Lane | Conc | N | errors | p50 (ms) | p95 (ms) | p99 (ms) |
|---|---:|---:|---:|---:|---:|---:|
| Graft remote | 1 | 100 | 0 | **0.839** | 1.059 | 2.977 |
| gRPC upstream | 1 | 100 | 0 | **1.297** | 1.743 | 5.058 |
| Graft remote | 4 | 80 | 0 | **3.047** | 4.793 | 4.889 |
| gRPC upstream | 4 | 80 | 0 | **1.726** | 5.648 | 5.997 |

Raw: `results/2026-12-16-inplace/`.

### Honest reading

- At **c=1**, Graft remote p50 was lower (~0.84 vs ~1.30 ms) on this run.
- At **c=4**, **gRPC was faster on p50** (~1.73 vs ~3.05 ms). Publish this weak case; do **not** headline c=1 alone.
- Single machine, unary cart ops, no TLS/auth/WAN. Do not claim “always faster than gRPC.”

## Topology flip

| Item | Result |
|---|---|
| Mode A | Converted `CartServiceTests` (in-process Graft Receiver surface + Redis) |
| Mode B | Graft NuGet Caller → `gg` remote |
| Flip | `GraftConfig.Host` / process choice only — **0 files / 0 LOC** |
| Timed | in-process tests ~1.5 s wall; remote smoke ~0.73 s wall (see `topology-flip.json`) |

## Repro (not committed harness)

1. `REDIS_ADDR=127.0.0.1:6379 ./src/cartservice/scripts/run-gg.sh`
2. `dotnet add package` from Vision `/nuget` line; set `GraftConfig.Host = ws://127.0.0.1:9080/ws`
3. Control: sparse-checkout upstream pin `src/cartservice`, `ASPNETCORE_URLS=http://127.0.0.1:7070 dotnet run`, Grpc.Net.Client bench
