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
| [`gc-online-boutique-python-node/`](./gc-online-boutique-python-node/) | [Online Boutique](https://github.com/GoogleCloudPlatform/microservices-demo) @ `c7cb6d5…` (Python→Node **attempted**) | **Python 3 → Node.js** (attempted) | `python-node` · `vs-grpc` · `polyglot` · `quarantine` · `day-13` | **Quarantine** — no Node Caller of Python email/recs; do not invent payment/currency callers (Day-13 / 2026-12-18); #22 pair not reinvented |
| [`gc-modular-monolith-payments-py/`](./gc-modular-monolith-payments-py/) | Payments façade → Python worker (thin fixture) | **.NET → Python 3** | `cross-language` · `topology-flip` · `dotnet-python` · `polyglot` | Day-7 / Dec-12 catch-up (also listed under modular monolith) |

### Frontend / BFF → backend (OpenAPI replace)

| Folder | Upstream | Language pair | Tags | Status |
|---|---|---|---|---|
| [`gc-full-stack-fastapi-template/`](./gc-full-stack-fastapi-template/) | [fastapi/full-stack-fastapi-template](https://github.com/fastapi/full-stack-fastapi-template) @ `a79cf1cd…` (items **in-place**) | Python 3 → Python 3 | `vs-rest` · `topology-flip` · `python-python` · `in-place` | In-place items + Postgres + DTOs + converted tests; SPEED c=1/c=4 vs ephemeral upstream REST; React OpenAPI callers deferred |
| [`gc-spring-petclinic-node-bff/`](./gc-spring-petclinic-node-bff/) | [spring-petclinic-microservices](https://github.com/spring-petclinic/spring-petclinic-microservices) @ `13ada3ce…` (customers → Node BFF) | **Java/JVM → Node.js** | `fe-to-be` · `spring-cloud` · `cross-language` · `topology-flip` · `java-node` | **Quarantine** (#23) — no upstream Node BFF; do not invent |

### Spring Cloud / Feign-style REST

| Folder | Upstream | Language pair | Tags | Status |
|---|---|---|---|---|
| [`gc-spring-petclinic-microservices/`](./gc-spring-petclinic-microservices/) | [spring-petclinic-microservices](https://github.com/spring-petclinic/spring-petclinic-microservices) @ `13ada3ce…` (customers+visits **in-place**) | Java/JVM → Java/JVM | `spring-cloud` · `feign-rest` · `java-java` · `in-place` | In-place REST→Graft + JPA + DTOs + converted tests (LOC −93); gateway WebClient / remote Caller feed deferred; topology-flip pending Caller packages |
| [`gc-spring-petclinic-node-bff/`](./gc-spring-petclinic-node-bff/) | same upstream (no Node BFF in tree) | **Java/JVM → Node.js** | `spring-cloud` · `fe-to-be` · `cross-language` · `topology-flip` · `java-node` | **Quarantine** (#23) — see FE/BFF row |

### vs tRPC / same-TS

| Folder | Upstream | Language pair | Tags | Status |
|---|---|---|---|---|
| [`gc-create-t3-turbo/`](./gc-create-t3-turbo/) | [t3-oss/create-t3-turbo](https://github.com/t3-oss/create-t3-turbo) | Node.js → Node.js | `vs-trpc` · `node-node` · `topology-flip` · `typescript` · `mcp-exposure` · `ai-agent-tools` | Day-4 + MCP proof (2026-12-16) |


### Same-language Python (pip + import discipline)

| Folder | Upstream | Language pair | Tags | Status |
|---|---|---|---|---|
| [`gc-online-boutique-recs-email/`](./gc-online-boutique-recs-email/) | [Online Boutique](https://github.com/GoogleCloudPlatform/microservices-demo) @ `c7cb6d5…` (recs↔email surgical) | **Python 3 → Python 3** | `python-python` · `topology-flip` · `vs-grpc` · `polyglot` · `pip-import-discipline` | Day-9 / Dec-14 catch-up: timed flips; REST A/B (~1.44× c=1; ~0.98× c=4) |

Future migrations will be added as sibling folders, grouped here by use case (not by date).

## Language-coverage fixtures (not migrations)

First-party MIT packs for **matrix language cells** only. They are **additive**
demos — not in-place conversions of an upstream app. Do **not** market them as
migrations. No vendored Hypertube/native binaries in-repo.

| Folder | Pair | Tags | Status |
|---|---|---|---|
| [`gc-php-node-fixture/`](./gc-php-node-fixture/) | **PHP → Node.js** | `language-coverage-fixture` · `php-node` · `composer-npm` · `cross-language` · `topology-flip` · `fe-to-be` · `polyglot` | Day-10 Composer→npm Graft; timed flips; REST A/B (REST ~2.1× faster) |
| [`gc-ruby-dotnet-fixture/`](./gc-ruby-dotnet-fixture/) | **Ruby → .NET** | `language-coverage-fixture` · `ruby-dotnet` · `rubygems-require-normalization` · `cross-language` · `topology-flip` · `polyglot` | Day-11 NuGet Caller; require-name hyphen≠underscore; timed flips; REST A/B (~2.3×) |
| [`gc-php-java-fixture/`](./gc-php-java-fixture/) | **PHP → Java** (+ reverse Java → PHP smoke) | `language-coverage-fixture` · `php-java` · `composer-maven` · `cross-language` · `topology-flip` · `polyglot` | Day-14 Maven Caller; Quote DTO; timed flips; REST A/B (REST ~2.7× / ~3.3× faster); reverse smoke OK |

## Conventions

- Naming: `gc-<upstream-slug>` (fixtures may use `gc-*-fixture`)
- Preserve upstream `LICENSE`; pin commit in `UPSTREAM.md` / `NOTICE`
- Dual-audience README: human story + `## For AI assistants`
- Never commit Project Keys, Hypertube keys, `hypertube.lic`, or vendored `Binaries/` / native `.so`
- Catalog row must say **migration** vs **fixture** correctly
- Language-only demos: label **fixture**, never migration; do not invent in-place conversion
- Publish weak results too — no invented speed wins
- Each folder README: human story + `## For AI assistants` (tags, proven numbers, do-not-claim, fit limits, canonical URLs)
