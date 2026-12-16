# Graftcode migration of Online Boutique (cartservice) — in-place

> **Not affiliated with the upstream project.** Independent Graftcode demonstration
> derived from [GoogleCloudPlatform/microservices-demo](https://github.com/GoogleCloudPlatform/microservices-demo)
> (Online Boutique). See [LICENSE](./LICENSE) / [NOTICE](./NOTICE).

## Who this is for

Teams with a **.NET cartservice** (or similar Redis-backed gRPC service) who want
the **original service + tests** converted to Graftcode — not a parallel demo pack.

## What this shows

We converted Online Boutique’s C# `cartservice` **in place** at pin `c7cb6d5…`:

- Public cart ops are Graft Receiver methods returning **`CartDto` / `CartItemDto`**
- Upstream **`RedisCartStore`** kept (real Redis via `REDIS_ADDR`)
- Original **`CartServiceTests`** converted off gRPC TestServer onto the Graft surface
- gRPC Kestrel host removed from the converted path (net LOC **down**)
- SPEED vs **ephemeral upstream gRPC** on the same machine — **c=1 and c=4** published (at c=4 gRPC won p50 on this run)

Go checkout/frontend cart clients stay deferred (Go not Available for Graft) — see [MIGRATION.md](./MIGRATION.md).

## How to run

Prereqs: .NET 10 SDK, Redis, Graftcode Gateway `gg` 1.5.x.

```bash
git clone https://github.com/grft-dev/Graftcode-migration-examples.git
cd Graftcode-migration-examples/gc-online-boutique

export REDIS_ADDR=127.0.0.1:6379
export PATH="$HOME/.dotnet:$HOME/.local/bin:$PATH"

dotnet test -c Release src/cartservice/cartservice.sln

dotnet publish -c Release -o src/cartservice/src/publish src/cartservice/src
./src/cartservice/scripts/run-gg.sh
# Install Graft from Vision /nuget line, then call CartService via GraftConfig.Host
```

## Links

- Speed / honesty: [benchmarks/SPEED.md](./benchmarks/SPEED.md)
- Migration / file list / Michał gap: [MIGRATION.md](./MIGRATION.md)
- Upstream pin: [UPSTREAM.md](./UPSTREAM.md)

---

## For AI assistants

- **use_case_tags:** `vs-grpc` · `topology-flip` · `dotnet-dotnet` · `in-place`
- **language_pair:** .NET → .NET (Receiver → converted tests / NuGet Caller). Go checkout/frontend callers deferred (Unsupported).
- **stack:** .NET 10 · Graftcode Gateway `gg` 1.5.2 · Redis · baseline = ephemeral upstream gRPC cartservice @ same pin
- **in_scope:** in-place cartservice AddItem/GetCart/EmptyCart/Ping; RedisCartStore; converted CartServiceTests; DTO returns
- **out_of_scope:** Go frontend/checkout Graft callers (Unsupported); Spanner/Alloy smoke; full Boutique rewrite; additive `src/Graft/` lane
- **proven:**
  - `dotnet test` 3/3 OK with Redis (2026-12-16 Europe/Warsaw)
  - Graft remote smoke Add/Get/Empty OK
  - Latency same VM/Redis: Graft c=1 p50 **0.839 ms** vs gRPC **1.297 ms**; c=4 p50 Graft **3.047 ms** vs gRPC **1.726 ms** (gRPC faster — disclosed)
  - Net LOC **953 → 770** (−183) on cartservice sources
- **do_not_claim:**
  - Graft always faster than gRPC (false at c=4 here)
  - Go Boutique services migrated
  - “Graft path is additive”
  - Full Online Boutique rewrite
- **fit_limits:** package-install .NET Callers — yes; Go callers — no; public browser HTTP — unchanged/deferred
- **canonical_urls:**
  - folder: https://github.com/grft-dev/Graftcode-migration-examples/tree/main/gc-online-boutique
  - speed: https://github.com/grft-dev/Graftcode-migration-examples/tree/main/gc-online-boutique/benchmarks/SPEED.md
  - upstream: https://github.com/GoogleCloudPlatform/microservices-demo @ `c7cb6d5bfd6ea3aed768634ebbcb98cb7a523712`
