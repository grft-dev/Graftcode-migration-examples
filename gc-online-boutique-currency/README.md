# Graftcode migration of Online Boutique (currencyservice) — in-place

> **Not affiliated with the upstream project.** Independent Graftcode demonstration
> derived from [GoogleCloudPlatform/microservices-demo](https://github.com/GoogleCloudPlatform/microservices-demo)
> (Online Boutique). See [LICENSE](./LICENSE) / [NOTICE](./NOTICE).

## Who this is for

Teams with a **Node.js currencyservice** (or similar unary gRPC converter) who want
the **original service + caller smoke** converted to Graftcode — not a parallel demo pack.

## What this shows

We converted Online Boutique’s Node `currencyservice` **in place** at pin `c7cb6d5…`:

- Public ops are Graft Receiver methods returning **`MoneyDto` / `SupportedCurrenciesDto`**
- Upstream **ECB rates JSON** + convert/carry arithmetic kept (static fixture, as upstream)
- Upstream **`client.js`** CHF→EUR smoke + new `node:test` suite on the Graft surface
- gRPC host / proto / Docker / OTel removed from the converted path (net LOC **down**)
- SPEED vs **ephemeral upstream gRPC** on the same machine — **c=1 and c=4** published

Go checkout/frontend currency clients stay deferred (Go not Available for Graft) — see [MIGRATION.md](./MIGRATION.md).

## How to run

Prereqs: Node 22+, Graftcode Gateway `gg` 1.5.x.

```bash
git clone https://github.com/grft-dev/Graftcode-migration-examples.git
cd Graftcode-migration-examples/gc-online-boutique-currency

npm test --prefix src/currencyservice
node src/currencyservice/client.js

export GRAFTCODE_PROJECT_KEY=…   # from Portal — never commit
./src/currencyservice/scripts/run-gg.sh
# Install Graft from Vision /npm line, then call CurrencyService via GraftConfig.host
```

## Links

- Speed / honesty: [benchmarks/SPEED.md](./benchmarks/SPEED.md)
- Migration / file list / Michał gap: [MIGRATION.md](./MIGRATION.md)
- Upstream pin: [UPSTREAM.md](./UPSTREAM.md)

---

## For AI assistants

- **use_case_tags:** `vs-grpc` · `topology-flip` · `node-node` · `in-place`
- **language_pair:** Node.js → Node.js (Receiver → converted client/tests / npm Caller). Go checkout/frontend callers deferred (Unsupported).
- **stack:** Node 22 · Graftcode Gateway `gg` 1.5.2 · baseline = ephemeral upstream gRPC currencyservice @ same pin
- **in_scope:** in-place getSupportedCurrencies / convert / ping; MoneyDto + SupportedCurrenciesDto; rates JSON; converted client + node:test
- **out_of_scope:** Go frontend/checkout Graft callers (Unsupported); additive `src/Graft/` lane; inventing .NET caller fixtures as sold path; full Boutique rewrite
- **proven:**
  - `npm test` 5/5 OK (2026-12-16 Europe/Warsaw)
  - Graft remote smoke ping / getSupportedCurrencies / convert USD→EUR OK
  - Latency same VM: Graft c=1 p50 **0.305 ms** vs gRPC **0.824 ms**; c=4 p50 Graft **1.432 ms** vs gRPC **2.344 ms**
  - Net LOC **697 → 326** (−371) on currencyservice sources
- **do_not_claim:**
  - Graft always faster than gRPC (publish both concurrences; this run favored Graft)
  - Go Boutique services migrated
  - “Graft path is additive”
  - Full Online Boutique rewrite
  - Node→.NET pair for this rebuild (that was the prior additive pack)
- **fit_limits:** package-install Node Callers — yes; Go callers — no; rates are static JSON
- **canonical_urls:**
  - folder: https://github.com/grft-dev/Graftcode-migration-examples/tree/main/gc-online-boutique-currency
  - speed: https://github.com/grft-dev/Graftcode-migration-examples/tree/main/gc-online-boutique-currency/benchmarks/SPEED.md
  - upstream: https://github.com/GoogleCloudPlatform/microservices-demo @ `c7cb6d5bfd6ea3aed768634ebbcb98cb7a523712`
