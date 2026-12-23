# Fixture notes — `gc-ruby-dotnet-fixture` (not a migration)

> **Catalog kind:** `language-coverage-fixture`. This pack is **not** an in-place
> conversion of an upstream application. Do not invent a migration story for it.

## Pair

**Ruby Receiver → .NET Caller** (language-runtime matrix day **11**).

## Why a fixture (not Bagisto, not a migration)

Bagisto / full storefronts keep public REST as the product edge and need heavier license review. Day-11 asks for a **small Ruby Receiver → .NET Caller** path that proves **RubyGems + require-name normalization**. This MIT fixture does that without claiming a full app rewrite or catalog migration.

## What was built

| Piece | Role |
|---|---|
| `order-pricing` gem | Ruby Receiver (gem name hyphenated; `require "order_pricing"`) |
| `OrderPricingReceiver` | Public unary surface: ping, catalog/quote as JSON strings, cents ints |
| NuGet Graft `graft.rubygems.order-pricing_ehin4n` | .NET Caller package (Vision / Project Key feed) |
| REST WEBrick control | Fair same-arithmetic baseline (config-only flip N/A) |

## Require-name normalization

| Artifact | Name |
|---|---|
| RubyGems package (Receiver) | `order-pricing` |
| Ruby `require` | `order_pricing` |
| Hint method | `RequireNameHint` → `gem=order-pricing;require=order_pricing` |
| NuGet Graft id | `graft.rubygems.order-pricing_<hash>` |
| Generated .NET methods | PascalCase (`QuoteTotalCents`, …) from Ruby snake_case |

Docs: package name and require name **may differ** — Vision / installed package are authoritative.

## Topology flip

Same caller: `GraftConfig.Host = "inmemory"` ↔ `ws://127.0.0.1:9080/ws` with `Module` = gem directory vs module id `order-pricing`. **0 files / 0 LOC**. Timed on 2026-12-16 — see `benchmarks/SPEED.md`.

## Binaries

Do **not** commit Hypertube / Graft `Binaries/` or native `.so` payloads. Restore via NuGet package restore when exercising inmemory locally.

## Out of scope

- Cataloging this as a **migration**
- In-place conversion of any upstream Ruby app
- Bagisto / full ecommerce apps
- gRPC control lane
- Streaming / duplex
- Public browser clients
- Claiming Ruby → .NET proves the reverse

## Credentials

- `GRAFTCODE_PROJECT_KEY` + registry from Project store secrets (never commit)
- Docs-sample `HYPERTUBE_KEY` for inmemory → writes `hypertube.lic` (gitignored)
- `HYPERTUBE_RUBY_RUNTIME_PATH` → MRI `libruby` shared library
