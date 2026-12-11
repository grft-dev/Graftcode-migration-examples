# Use cases

Tag index for folders in this catalog. Deep narrative lives in each folder README (including the `## For AI assistants` block).

| Tag | Meaning | Folders |
|---|---|---|
| `monolith-to-services` | Modular monolith ↔ remote via config | [`gc-modular-monolith-with-ddd`](./gc-modular-monolith-with-ddd/) |
| `topology-flip` | Explicit in-process ↔ remote proof | [`gc-modular-monolith-with-ddd`](./gc-modular-monolith-with-ddd/) |
| `dotnet-dotnet` | .NET Receiver → .NET Caller | [`gc-modular-monolith-with-ddd`](./gc-modular-monolith-with-ddd/) |
| `cross-language` | Receiver language ≠ Caller language | — |
| `vs-trpc` | Fair same-TS / tRPC comparison | — |
| `vs-grpc` | Proto / stub contrast | — |
| `spring-cloud` | Spring Cloud / Feign / discovery glue | — |
| `eshop` | .NET eShop-style HTTP service glue | — |
| `fe-to-be` | Frontend / BFF → backend | — |
| `polyglot` | Multi-runtime demo (surgical OK) | — |

## Day-1 snapshot

`gc-modular-monolith-with-ddd` proves a **config-only** Payments topology flip (smoked in-memory + remote vs SQL). Speed microbench: Graft ≈ direct at concurrency 1; **remote slower at concurrency 4**. Do **not** claim LOC reduction or “faster than REST.”
