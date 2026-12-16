# Use cases

Tag index for folders in this catalog. Deep narrative lives in each folder README (including the `## For AI assistants` block).

| Tag | Meaning | Folders |
|---|---|---|
| `monolith-to-services` | Modular monolith ↔ remote via config | [`gc-modular-monolith-with-ddd`](./gc-modular-monolith-with-ddd/) |
| `topology-flip` | Explicit in-process ↔ remote or host retarget proof | [`gc-modular-monolith-with-ddd`](./gc-modular-monolith-with-ddd/) · [`gc-online-boutique`](./gc-online-boutique/) · [`gc-online-boutique-currency`](./gc-online-boutique-currency/) · [`gc-create-t3-turbo`](./gc-create-t3-turbo/) · [`gc-spring-petclinic-microservices`](./gc-spring-petclinic-microservices/) · [`gc-full-stack-fastapi-template`](./gc-full-stack-fastapi-template/) · [`gc-spring-petclinic-node-bff`](./gc-spring-petclinic-node-bff/) · [`gc-online-boutique-recs-email`](./gc-online-boutique-recs-email/) · [`gc-php-node-fixture`](./gc-php-node-fixture/) · [`gc-ruby-dotnet-fixture`](./gc-ruby-dotnet-fixture/) |
| `dotnet-dotnet` | .NET Receiver → .NET Caller | [`gc-modular-monolith-with-ddd`](./gc-modular-monolith-with-ddd/) · [`gc-online-boutique`](./gc-online-boutique/) |
| `in-place` | Original tree converted (not additive `src/Graft/`) | [`gc-online-boutique`](./gc-online-boutique/) · [`gc-online-boutique-currency`](./gc-online-boutique-currency/) · [`gc-full-stack-fastapi-template`](./gc-full-stack-fastapi-template/) |
| `dotnet-python` | .NET Receiver → Python 3 Caller | *(none — `gc-modular-monolith-payments-py` quarantined 2026-12-16)* |
| `cross-language` | Receiver language ≠ Caller language | [`gc-spring-petclinic-node-bff`](./gc-spring-petclinic-node-bff/) · [`gc-php-node-fixture`](./gc-php-node-fixture/) · [`gc-ruby-dotnet-fixture`](./gc-ruby-dotnet-fixture/) |
| `vs-trpc` | Fair same-TS / tRPC comparison | [`gc-create-t3-turbo`](./gc-create-t3-turbo/) |
| `mcp-exposure` | Gateway `/mcp` tools from static Receiver methods (url-only client) | [`gc-create-t3-turbo`](./gc-create-t3-turbo/) |
| `ai-agent-tools` | Agent-facing MCP / tool-call proof pack | [`gc-create-t3-turbo`](./gc-create-t3-turbo/) |
| `vs-grpc` | Proto / stub contrast | [`gc-online-boutique`](./gc-online-boutique/) · [`gc-online-boutique-currency`](./gc-online-boutique-currency/) · [`gc-online-boutique-recs-email`](./gc-online-boutique-recs-email/) |
| `vs-rest` | OpenAPI / HTTP control contrast (ephemeral upstream OK) | [`gc-full-stack-fastapi-template`](./gc-full-stack-fastapi-template/) |
| `python-python` | Same-stack Python 3 (pip Caller) | [`gc-online-boutique-recs-email`](./gc-online-boutique-recs-email/) · [`gc-full-stack-fastapi-template`](./gc-full-stack-fastapi-template/) |
| `pip-import-discipline` | pip Graft + Receiver import/init side-effect notes | [`gc-online-boutique-recs-email`](./gc-online-boutique-recs-email/) |
| `node-node` | Same-stack Node.js | [`gc-create-t3-turbo`](./gc-create-t3-turbo/) · [`gc-online-boutique-currency`](./gc-online-boutique-currency/) |
| `typescript` | TypeScript / npm Graft story | [`gc-create-t3-turbo`](./gc-create-t3-turbo/) |
| `spring-cloud` | Spring Cloud / Feign / discovery / WebClient glue | [`gc-spring-petclinic-microservices`](./gc-spring-petclinic-microservices/) · [`gc-spring-petclinic-node-bff`](./gc-spring-petclinic-node-bff/) |
| `feign-rest` | REST client glue contrast (WebClient/Feign-class) | [`gc-spring-petclinic-microservices`](./gc-spring-petclinic-microservices/) · [`gc-spring-petclinic-node-bff`](./gc-spring-petclinic-node-bff/) |
| `java-java` | Same-stack Java/JVM | [`gc-spring-petclinic-microservices`](./gc-spring-petclinic-microservices/) |
| `java-node` | Java/JVM Receiver → Node.js Caller | [`gc-spring-petclinic-node-bff`](./gc-spring-petclinic-node-bff/) |
| `eshop` | .NET eShop-style / Payments HTTP service glue | *(none — `gc-modular-monolith-payments-py` quarantined 2026-12-16)* |
| `fe-to-be` | Frontend / BFF → backend | [`gc-full-stack-fastapi-template`](./gc-full-stack-fastapi-template/) · [`gc-spring-petclinic-node-bff`](./gc-spring-petclinic-node-bff/) · [`gc-php-node-fixture`](./gc-php-node-fixture/) |
| `openapi-replace` | OpenAPI / HTTP client glue contrast | [`gc-full-stack-fastapi-template`](./gc-full-stack-fastapi-template/) _(items in-place; React OpenAPI deferred)_ |
| `python-node` | Python 3 Receiver → Node.js Caller | _(none currently — FastAPI rebuild is python-python; React OpenAPI deferred)_ |
| `php-node` | PHP Receiver → Node.js Caller | [`gc-php-node-fixture`](./gc-php-node-fixture/) |
| `composer-npm` | Composer Receiver → npm Graft Caller | [`gc-php-node-fixture`](./gc-php-node-fixture/) |
| `polyglot` | Multi-runtime demo (surgical OK) | [`gc-online-boutique-recs-email`](./gc-online-boutique-recs-email/) · [`gc-php-node-fixture`](./gc-php-node-fixture/) · [`gc-ruby-dotnet-fixture`](./gc-ruby-dotnet-fixture/) |
| `ruby-dotnet` | Ruby Receiver → .NET Caller | [`gc-ruby-dotnet-fixture`](./gc-ruby-dotnet-fixture/) |
| `rubygems-require-normalization` | Gem name ≠ require name (hyphen vs underscore) | [`gc-ruby-dotnet-fixture`](./gc-ruby-dotnet-fixture/) |

## Quarantine — modular-monolith-payments-py (.NET → Python)

`gc-modular-monolith-payments-py` is **quarantined (2026-12-16)**: Day-7 was an additive thin Graft fixture (in-memory store, `*Json` APIs, invented Python callers). Boss in-place rebuild aborted — no real upstream tree in this folder; converting full MyMeetings Payments hits the sibling **`IEventsBus`** gap (PR #15) and must not be invented around. Do **not** cite as a completed migration. Gap filed for Michał.

## Day-1 snapshot

`gc-modular-monolith-with-ddd` proves a **config-only** Payments topology flip (smoked in-memory + remote vs SQL). Speed microbench: Graft ≈ direct at concurrency 1; **remote slower at concurrency 4**. Do **not** claim LOC reduction or “faster than REST.”
