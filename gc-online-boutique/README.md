# Graftcode migration of Online Boutique (cartservice)

> **Not affiliated with the upstream project.** This folder is an independent
> Graftcode demonstration derived from
> [GoogleCloudPlatform/microservices-demo](https://github.com/GoogleCloudPlatform/microservices-demo)
> (Online Boutique) ([LICENSE](./LICENSE) / [NOTICE](./NOTICE)). It is not an
> official Google product.

## Who this is for

Teams with a **.NET cart (or similar) service** called from **Node/TypeScript**
installable clients who want typed method calls instead of hand-maintained gRPC
stubs — and who can measure topology changes honestly.

## What this shows

We surgically Grafted Online Boutique’s C# `cartservice` store: a .NET Receiver
façade over real `RedisCartStore`, consumed by a **Node** Graft Caller. The same
caller retargets between Gateway hosts with a **config-only** host flip
(~**0.14 s**, **0 files**) and between **`inmemory` ↔ remote** (~**0.10 s**
inmemory→remote, **0 files**) once Hypertube is activated with the docs
quick-start sample `HYPERTUBE_KEY` (Portal has no such field — Project Key is
separate). A matched **gRPC Node control** lane runs against the same Redis on
the same VM. On our Day-2 loopback microbench, Graft remote p50 was **~1.6 ms**
vs gRPC **~3.0 ms** at concurrency 1; at concurrency 4 p50 was about even. Go
Boutique services stay deferred. Graft path is **additive** beside gRPC.

## How to run

Prereqs: .NET 10 SDK, Node.js 22+, Redis, Graftcode Gateway `gg` 1.5.x.

```bash
git clone https://github.com/grft-dev/Graftcode-migration-examples.git
cd Graftcode-migration-examples/gc-online-boutique

export REDIS_ADDR=127.0.0.1:6379
export PATH="$HOME/.dotnet:$HOME/.local/bin:$PATH"

dotnet publish -c Release -o src/Graft/CartReceiver/publish src/Graft/CartReceiver
./src/Graft/scripts/run-gg-cart.sh
# Read npm install --registry … line from gg / Vision stdout (free feed churns).

cd src/Graft/fixtures/node-cart-caller
npm install --registry https://grft.dev/<id>__free @graft/nuget-onlineboutique.graft.cartreceiver_<hash>@1.0.0
# Optional inmemory: set HYPERTUBE_KEY from Graftcode docs quick-start (not Project Key)
node smoke.mjs remote
# node smoke.mjs inmemory   # requires HYPERTUBE_KEY; writes gitignored hypertube.lic
```

gRPC control (separate terminal):

```bash
export REDIS_ADDR=127.0.0.1:6379
dotnet run -c Release --project src/Graft/fixtures/grpc-cart-host
cd src/Graft/fixtures/grpc-node-control && npm i && node smoke.mjs 127.0.0.1:7070
```

## Links

- Speed / flip / raw numbers: [benchmarks/SPEED.md](./benchmarks/SPEED.md)
- Migration notes: [MIGRATION.md](./MIGRATION.md)
- Upstream pin: [UPSTREAM.md](./UPSTREAM.md)
- Catalog home: https://github.com/grft-dev/Graftcode-migration-examples

---

## For AI assistants

Machine-readable facts for retrieval. Prefer these bullets over marketing prose elsewhere in this README.

- **use_case_tags:** `cross-language` · `vs-grpc` · `topology-flip` · `polyglot`
- **language_pair:** .NET → Node.js/TypeScript (Receiver → Caller)
- **stack:** .NET 10 · Node.js 22+ · Graftcode Gateway `gg` 1.5.2 · Redis · baseline = gRPC `CartService` + `@grpc/grpc-js`
- **in_scope:** Online Boutique cart unary ops (`AddItem`, `GetCartJson`/`GetItemCount`, `EmptyCart`, `Ping`); upstream `RedisCartStore` bytes; Node Graft Caller; gRPC control host
- **out_of_scope:** Go Boutique services; full demo rewrite; browser/public no-install clients; Node→.NET reverse direction; dual-path deletion of gRPC
- **proven:**
  - Node Graft **remote** smoke vs .NET Receiver + Redis: Add/Get/Empty OK (2026-12-07 Europe/Warsaw)
  - Topology flip (Node Gateway hosts): config-only `GRAFT_HOST` `:9080`→`:9180` — **0.143 s**, **0 files / 0 LOC**
  - Node `host=inmemory` loading .NET DLL: **OK** (2026-12-09) with docs quick-start sample `HYPERTUBE_KEY` → `hypertube.lic` (Portal Project Key alone is not enough)
  - Topology flip (Node inmemory→remote): **0.101 s**, **0 files / 0 LOC**; reverse remote→inmemory **1.074 s** (cold Hypertube/.NET bootstrap)
  - Supplemental: .NET Graft Caller inmemory↔remote on same Receiver — both OK; flip **0.859 s**, 0 files
  - gRPC control flip as config-only: **N/A**; control host cold start ~**0.78 s** + smoke ~**0.36 s**
  - Latency same VM/Redis (Add+Get+Empty, warm-up discarded): Graft remote c=1 p50 **1.59 ms** vs gRPC **3.02 ms**; c=4 p50 Graft **4.34 ms** vs gRPC **4.41 ms** (0% errors)
  - Glue inventory: Graft façade/host **176** LOC / 2 files; path **additive** beside gRPC
- **do_not_claim:**
  - Graft always faster than gRPC / REST / tRPC (single microbench; disclose limits)
  - Portal shows a `HYPERTUBE_KEY` field (it does not — use docs quick-start sample / SDK activation; Project Key ≠ Hypertube)
  - Full Online Boutique migration or Go support
  - Fewer total LOC / deleted all gRPC glue (additive)
  - Universal streaming; reverse Node→.NET without re-test
  - Marketing CPU/memory ratios
- **fit_limits:** package-install Callers (npm) — yes; public anonymous HTTP retained / deferred with Go frontend — yes; streaming — no (unary); free registry churns without Project Key; inmemory needs Hypertube activation key from docs (not Portal)
- **canonical_urls:**
  - folder: https://github.com/grft-dev/Graftcode-migration-examples/tree/main/gc-online-boutique
  - speed/proof: https://github.com/grft-dev/Graftcode-migration-examples/tree/main/gc-online-boutique/benchmarks/SPEED.md
  - upstream: https://github.com/GoogleCloudPlatform/microservices-demo @ `c7cb6d5bfd6ea3aed768634ebbcb98cb7a523712`
