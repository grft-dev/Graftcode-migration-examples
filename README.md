# Graftcode migration examples

Public catalog of **Graftcode migration showcases** under [`grft-dev`](https://github.com/grft-dev).
Each migration lives in its own sibling folder (`gc-<upstream-slug>/`).

> Independent demonstrations — **not affiliated** with upstream authors. See each
> folder’s `NOTICE` / disclaimer. Folder READMEs are **dual-audience** (human story + `## For AI assistants`).

Browse by tag: [`USE-CASES.md`](./USE-CASES.md).

## Migrations by use case

### Modular monolith → services / topology flip

| Folder | Upstream | Language pair | Tags | Status |
|---|---|---|---|---|
| [`gc-modular-monolith-with-ddd/`](./gc-modular-monolith-with-ddd/) | [kgrzybek/modular-monolith-with-ddd](https://github.com/kgrzybek/modular-monolith-with-ddd) @ `91c8ef24…` | .NET → .NET | `monolith-to-services` · `topology-flip` · `dotnet-dotnet` | Day-1 Payments Graft path + honest speed microbench (no Graft speed win) |
| [`gc-modular-monolith-payments-py/`](./gc-modular-monolith-payments-py/) | Payments façade (thin MIT fixture inspired by modular-monolith-with-ddd @ `91c8ef24…`) | **.NET → Python 3** | `cross-language` · `topology-flip` · `eshop` · `dotnet-python` · `polyglot` | Day-7 / Dec-12 catch-up: pip Caller; timed flips; REST A/B (~1.75× c=1; ~1.06× c=4) |

### Cross-language / polyglot (vs gRPC)

| Folder | Upstream | Language pair | Tags | Status |
|---|---|---|---|---|
| [`gc-online-boutique/`](./gc-online-boutique/) | [Online Boutique / microservices-demo](https://github.com/GoogleCloudPlatform/microservices-demo) @ `c7cb6d5…` (cart **in-place**) | .NET → .NET | `vs-grpc` · `topology-flip` · `dotnet-dotnet` · `in-place` | In-place cartservice + converted tests; Redis; DTO returns; SPEED c=1/c=4 vs ephemeral upstream gRPC (c=4 favors gRPC); Go callers deferred |
| [`gc-online-boutique-currency/`](./gc-online-boutique-currency/) | [Online Boutique currencyservice](https://github.com/GoogleCloudPlatform/microservices-demo) @ `c7cb6d5…` (currency **in-place**) | Node.js → Node.js | `vs-grpc` · `topology-flip` · `node-node` · `in-place` | In-place CurrencyService + DTOs + converted client/tests; SPEED c=1/c=4 vs ephemeral upstream gRPC; Go callers deferred |
| [`gc-modular-monolith-payments-py/`](./gc-modular-monolith-payments-py/) | Payments façade → Python worker (thin fixture) | **.NET → Python 3** | `cross-language` · `topology-flip` · `dotnet-python` · `polyglot` | Day-7 / Dec-12 catch-up (also listed under modular monolith) |
| [`gc-php-node-fixture/`](./gc-php-node-fixture/) | PHP catalog-quote fixture → Node BFF | **PHP → Node.js** | `cross-language` · `topology-flip` · `php-node` · `composer-npm` · `fe-to-be` | Day-10/Dec-15 catch-up (also listed under FE/BFF) |
| [`gc-ruby-dotnet-fixture/`](./gc-ruby-dotnet-fixture/) | First-party MIT `order-pricing` Ruby gem fixture | **Ruby → .NET** | `cross-language` · `topology-flip` · `polyglot` · `ruby-dotnet` · `rubygems-require-normalization` | Day-11 / Dec-16: NuGet Caller; timed flips; REST A/B (~2.3× c=1 / c=4) |

### Frontend / BFF → backend (OpenAPI replace)

| Folder | Upstream | Language pair | Tags | Status |
|---|---|---|---|---|
| [`gc-full-stack-fastapi-template/`](./gc-full-stack-fastapi-template/) | [fastapi/full-stack-fastapi-template](https://github.com/fastapi/full-stack-fastapi-template) @ `a79cf1cd…` (items surgical) | Python 3 → Node.js/TS | `fe-to-be` · `openapi-replace` · `cross-language` · `topology-flip` · `python-node` · `mcp-exposure` · `ai-agent-tools` | Day-6 items Graft + timed flips + REST A/B (~3.7× / ~2.7×); MCP url-only + token harness (2026-12-16) |
| [`gc-spring-petclinic-node-bff/`](./gc-spring-petclinic-node-bff/) | [spring-petclinic-microservices](https://github.com/spring-petclinic/spring-petclinic-microservices) @ `13ada3ce…` (customers → Node BFF) | **Java/JVM → Node.js** | `fe-to-be` · `spring-cloud` · `cross-language` · `topology-flip` · `java-node` | Day-8/Dec-13 catch-up: timed flips + REST A/B (REST slightly faster; long→JS strings) |
| [`gc-php-node-fixture/`](./gc-php-node-fixture/) | First-party PHP catalog-quote fixture (Bagisto deferred — public REST) | **PHP → Node.js** | `fe-to-be` · `cross-language` · `topology-flip` · `php-node` · `composer-npm` | Day-10/Dec-15 catch-up: Composer→npm Graft; timed flips; REST A/B (REST ~2.1× faster) |

### Spring Cloud / Feign-style REST

| Folder | Upstream | Language pair | Tags | Status |
|---|---|---|---|---|
| [`gc-spring-petclinic-microservices/`](./gc-spring-petclinic-microservices/) | [spring-petclinic-microservices](https://github.com/spring-petclinic/spring-petclinic-microservices) @ `13ada3ce…` (customers↔visits surgical) | Java/JVM → Java/JVM | `spring-cloud` · `topology-flip` · `feign-rest` · `java-java` | Day-3/Dec-8 catch-up: timed flips + REST A/B (REST faster on loopback) |
| [`gc-spring-petclinic-node-bff/`](./gc-spring-petclinic-node-bff/) | same upstream (customers surgical → Node edge) | **Java/JVM → Node.js** | `spring-cloud` · `fe-to-be` · `cross-language` · `topology-flip` · `java-node` | Day-8/Dec-13 catch-up (see FE/BFF row) |

### vs tRPC / same-TS

| Folder | Upstream | Language pair | Tags | Status |
|---|---|---|---|---|
| [`gc-create-t3-turbo/`](./gc-create-t3-turbo/) | [t3-oss/create-t3-turbo](https://github.com/t3-oss/create-t3-turbo) @ `8f945b7…` | Node.js → Node.js | *(quarantined)* | **QUARANTINED 2026-12-16** — additive Day-4 fixture only; not an in-place migration (browser tRPC callers / Vercel Postgres / no post tests; gap for Michał) |


### Same-language Python (pip + import discipline)

| Folder | Upstream | Language pair | Tags | Status |
|---|---|---|---|---|
| [`gc-online-boutique-recs-email/`](./gc-online-boutique-recs-email/) | [Online Boutique](https://github.com/GoogleCloudPlatform/microservices-demo) @ `c7cb6d5…` (recs↔email surgical) | **Python 3 → Python 3** | `python-python` · `topology-flip` · `vs-grpc` · `polyglot` · `pip-import-discipline` | Day-9 / Dec-14 catch-up: timed flips; REST A/B (~1.44× c=1; ~0.98× c=4) |

### RubyGems fixture (require-name normalization)

| Folder | Upstream | Language pair | Tags | Status |
|---|---|---|---|---|
| [`gc-ruby-dotnet-fixture/`](./gc-ruby-dotnet-fixture/) | First-party MIT `order-pricing` (gem `order-pricing` / require `order_pricing`) | **Ruby → .NET** | `ruby-dotnet` · `rubygems-require-normalization` · `cross-language` · `topology-flip` · `polyglot` | Day-11 / Dec-16: timed flips; REST A/B (~2.3×) |

Future migrations will be added as sibling folders, grouped here by use case (not by date).

## Conventions

- Naming: `gc-<upstream-slug>`
- Preserve upstream `LICENSE`; pin commit in `UPSTREAM.md` / `NOTICE`
- Dual-audience README: human story + `## For AI assistants`
- Never commit Project Keys, Hypertube keys, or `hypertube.lic`
- Publish weak results too — no invented speed wins
- Each folder README: human story + `## For AI assistants` (tags, proven numbers, do-not-claim, fit limits, canonical URLs)
