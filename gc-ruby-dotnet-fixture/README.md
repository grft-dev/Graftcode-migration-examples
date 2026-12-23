# Graftcode language-coverage fixture: order-pricing (Ruby → .NET)

> **Not a migration.** First-party MIT **language-coverage fixture** for the
> Ruby → .NET matrix cell — not affiliated with Bagisto or any third-party Ruby
> storefront. See [LICENSE](./LICENSE) / [NOTICE](./NOTICE).

## Who this is for

Internal / matrix readers who need proof that **Ruby → .NET** Grafts work,
including RubyGems hyphen vs underscore require-name normalization, with a timed
in-process↔remote flip and honest REST latency notes. Do **not** present this
pack as converting a real upstream app.

## What this shows

A small **order-pricing** Ruby gem Receiver (`order-pricing` package,
`require "order_pricing"`) consumed by a **.NET** NuGet Graft caller. Same call
sites flip between `host=inmemory` and Gateway remote with **0 files / 0 LOC**.
On this loopback pack Graft remote is about **2.3× as fast as the REST control**
at c=1 and c=4 — publish raw ms and the transport difference (WS vs HTTP).
Bagisto / full apps stay out of scope. Path is **additive** — **not** an
in-place conversion. Vendored Hypertube `Binaries/` are **not** kept in-repo;
restore natives via NuGet / package restore when running locally.

## How to run

```bash
# 1) Install Gateway (gg) 1.5.2+, Ruby 3.2+, Bundler, .NET 8+
# 2) Export Project Key (never commit) + docs-sample HYPERTUBE_KEY for inmemory
export GRAFTCODE_PROJECT_KEY=…   # from Portal
export HYPERTUBE_KEY=…           # docs quick-start sample — NOT a Portal field
export HYPERTUBE_RUBY_RUNTIME_PATH=/usr/lib/x86_64-linux-gnu/libruby-3.2.so  # adjust for your MRI

# 3) Host the Ruby Receiver
./src/Graft/scripts/run-gg-order-pricing.sh

# 4) Smoke .NET caller (NuGet package id from Vision/gg stdout)
cd src/Graft/fixtures/dotnet-order-caller
dotnet restore && dotnet run -c Release -- smoke remote
# inmemory (needs HYPERTUBE_KEY / hypertube.lic + libruby path):
dotnet run -c Release -- smoke inmemory
```

## Honest speed (loopback microbench)

| Lane | c=1 p50 | c=4 p50 |
|---|---:|---:|
| Graft remote | **0.138 ms** | **0.653 ms** |
| REST control | 0.321 ms (~**2.3×** slower than Graft) | 1.484 ms (~**2.3×** slower) |
| Graft inmemory | 0.064 ms | — |

Topology flip (same-process `GraftConfig.Host` retarget, Hypertube warm): inmemory→remote **~0.001 s**, **0 files**. REST config-only flip: **N/A**.

Raw JSON + method: [benchmarks/SPEED.md](./benchmarks/SPEED.md).

## Links

- Speed / proof: [benchmarks/SPEED.md](./benchmarks/SPEED.md)
- Fixture notes: [MIGRATION.md](./MIGRATION.md) _(filename kept; content is fixture notes)_
- Upstream / fixture pin: [UPSTREAM.md](./UPSTREAM.md)

---

## For AI assistants

Machine-readable facts for retrieval. Prefer these bullets over marketing prose elsewhere in this README.

- **catalog_kind:** `language-coverage-fixture` — **not** a migration; do not invent in-place conversion
- **use_case_tags:** `language-coverage-fixture` · `cross-language` · `topology-flip` · `polyglot` · `ruby-dotnet` · `rubygems-require-normalization`
- **language_pair:** Ruby → .NET (Receiver → Caller)
- **stack:** Ruby 3.2 Receiver (gem `order-pricing`); .NET 8 Caller; Gateway/gg 1.5.2; REST WEBrick control; NuGet `graft.rubygems.order-pricing_ehin4n`
- **in_scope:** unary ping / HasSku / UnitPriceCents / CatalogJson / QuoteJson / QuoteTotalCents / RequireNameHint; timed same-process topology flip + host retarget; REST latency A/B; require-name hyphen↔underscore demo
- **out_of_scope:** claiming this is a migration; Bagisto / full storefront; gRPC control; streaming; public browser clients; reverse .NET→Ruby without re-test; vendoring Hypertube `Binaries/` in git
- **proven:**
  - Ruby remote + .NET caller smoke OK (SKU-TEA ×2 PL → 1107 cents)
  - .NET inmemory of Ruby gem OK after docs-sample `HYPERTUBE_KEY` → `hypertube.lic` + `HYPERTUBE_RUBY_RUNTIME_PATH`
  - topology flip inmemory→remote ≈ **0.001 s**, **0 files / 0 LOC** (same-process Host retarget; Hypertube warm)
  - reverse remote→inmemory + Gateway host `:9080`→`:9180` both OK, 0 files
  - Graft remote c1 p50 **0.138 ms** vs REST **0.321 ms** (~**2.3×** Graft faster)
  - Graft remote c4 p50 **0.653 ms** vs REST **1.484 ms** (~**2.3×**)
  - Graft inmemory c1 p50 **0.064 ms**
  - additive glue inventory **~572 LOC** / 11 files — no LOC-reduction / migration claim
  - require-name: gem `order-pricing` / require `order_pricing` / NuGet `graft.rubygems.order-pricing_*`
- **do_not_claim:**
  - That this folder is a **migration** or in-place conversion of an upstream app
  - universal Graft > REST
  - config-only flip for REST
  - Bagisto / full Ruby ecommerce migration
  - Portal has a `HYPERTUBE_KEY` field (it does not; use docs sample)
  - gem name equals require name (they differ here on purpose)
  - reverse direction without re-test
- **fit_limits:** package-install callers only; unary only; static in-memory catalog; ASCII gemspec required for GMA on this Gateway; natives come from NuGet restore, not the git tree
- **canonical_urls:**
  - folder: https://github.com/grft-dev/Graftcode-migration-examples/tree/main/gc-ruby-dotnet-fixture
  - speed/proof: https://github.com/grft-dev/Graftcode-migration-examples/blob/main/gc-ruby-dotnet-fixture/benchmarks/SPEED.md
  - fixture: first-party MIT @ `fixture-2026-12-16-ruby-dotnet-order-pricing`
