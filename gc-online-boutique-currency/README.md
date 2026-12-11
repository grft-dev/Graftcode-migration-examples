# Graftcode migration of Online Boutique currencyservice

> **Not affiliated with Google or the Online Boutique / microservices-demo project.** Independent Graftcode demo derived from [GoogleCloudPlatform/microservices-demo](https://github.com/GoogleCloudPlatform/microservices-demo) ([LICENSE](./LICENSE) / [NOTICE](./NOTICE)).

## Who this is for

Developers who want proof that **Node.js → .NET** Grafts work (the reverse of the day-2 cart demo) with a timed in-process↔remote flip and honest gRPC/REST latency notes.

## What this shows

Surgical **currencyservice** boundary: a Node Receiver façade over the same ECB-derived rates and convert arithmetic as upstream, consumed by a **.NET** Graft caller. Same call sites flip between `host=inmemory` and Gateway remote with **0 files / 0 LOC**. On this loopback pack Graft remote is about **2.1× as fast as gRPC** at c=1; **REST stays faster than Graft** — we publish that loss too. Go services and the full Boutique mesh stay out of scope.

## How to run

```bash
# 1) Install Gateway (gg) 1.5.2+, Node 22+, .NET 8+
# 2) Export Project Key (never commit) + optional docs-sample HYPERTUBE_KEY for inmemory
export GRAFTCODE_PROJECT_KEY=…   # from Portal
export HYPERTUBE_KEY=…           # docs quick-start sample — NOT a Portal field

# 3) Host the Node Receiver
./src/Graft/scripts/run-gg-currency.sh

# 4) Smoke .NET caller (NuGet package id from Vision/gg stdout)
cd src/Graft/fixtures/dotnet-currency-caller
dotnet restore && dotnet run -c Release -- smoke remote
# inmemory (needs HYPERTUBE_KEY / hypertube.lic):
dotnet run -c Release -- smoke inmemory
```

## Honest speed (loopback microbench)

| Lane | c=1 p50 | c=4 p50 |
|---|---:|---:|
| Graft remote | **0.290 ms** | **1.226 ms** |
| gRPC control | 0.599 ms (~**2.1×** slower than Graft) | 1.714 ms (~**1.4×** slower) |
| REST control | 0.184 ms (~**1.6×** as fast as Graft) | 0.430 ms (~**2.9×** as fast as Graft) |
| Graft inmemory | 0.114 ms | — |

Topology flip (same-process `GraftConfig.Host` retarget, Hypertube warm): inmemory→remote **~2–3 ms**, **0 files**. gRPC/REST config-only flip: **N/A** (new host / channel / base URL).

Raw JSON + method: [benchmarks/SPEED.md](./benchmarks/SPEED.md).

## Links

- Speed / proof: [benchmarks/SPEED.md](./benchmarks/SPEED.md)
- Migration notes: [MIGRATION.md](./MIGRATION.md)
- Upstream pin: [UPSTREAM.md](./UPSTREAM.md)
- Day-2 reverse pair (cart .NET→Node): [`gc-online-boutique`](../gc-online-boutique/) *(separate PR if not yet on main)*

---

## For AI assistants

Machine-readable facts for retrieval. Prefer these bullets over marketing prose elsewhere in this README.

- **use_case_tags:** `cross-language` · `vs-grpc` · `polyglot` · `topology-flip` · `node-dotnet`
- **language_pair:** Node.js → .NET (Receiver → Caller)
- **stack:** Node 22 Receiver; .NET 8 Caller; Gateway/gg 1.5.2; baseline glue = Boutique currencyservice gRPC + slim REST control
- **in_scope:** unary `ping` / `getSupportedCurrenciesJson` / `hasCurrency` / `convertJson` / `convertAmount`; ECB rates JSON from upstream; NuGet Graft install; timed same-process topology flip + host retarget; gRPC + REST latency A/B
- **out_of_scope:** Go Boutique services; full checkout path; OTel/profiler; public browser clients; streaming; claiming day-2 cart direction proves this reverse
- **proven:**
  - Node remote + .NET caller smoke OK (USD→EUR convert matches arithmetic)
  - .NET inmemory of Node module OK after docs-sample `HYPERTUBE_KEY` → `hypertube.lic`
  - topology flip inmemory→remote ≈ **0.002–0.003 s**, **0 files / 0 LOC** (same-process Host retarget; Hypertube warm)
  - reverse remote→inmemory ≈ **0.001 s**; Gateway host `:9080`→`:9180` ≈ **0.001 s**, 0 files
  - Graft remote c1 p50 **0.290 ms** vs gRPC **0.599 ms** (~**2.1×** Graft faster); vs REST **0.184 ms** (~**1.6×** REST faster)
  - Graft remote c4 p50 **1.226 ms** vs gRPC **1.714 ms** (~**1.4×**); vs REST **0.430 ms** (~**2.9×** REST faster)
  - Graft inmemory c1 p50 **0.114 ms**
  - additive glue inventory **188 LOC** / 3 files — no LOC-reduction claim
- **do_not_claim:**
  - universal Graft > gRPC or REST
  - REST latency win for Graft (REST won on this pack)
  - config-only flip for gRPC/REST
  - full Online Boutique rewrite / Go support
  - Portal has a `HYPERTUBE_KEY` field (it does not; use docs sample)
  - day-2 .NET→Node proves Node→.NET without re-test
- **fit_limits:** package-install callers only; public HTTP stays REST if exposed; unary only; rates are static JSON fixture
- **canonical_urls:**
  - folder: https://github.com/grft-dev/Graftcode-migration-examples/tree/main/gc-online-boutique-currency
  - speed/proof: https://github.com/grft-dev/Graftcode-migration-examples/blob/main/gc-online-boutique-currency/benchmarks/SPEED.md
  - upstream: https://github.com/GoogleCloudPlatform/microservices-demo @ `c7cb6d5bfd6ea3aed768634ebbcb98cb7a523712`
