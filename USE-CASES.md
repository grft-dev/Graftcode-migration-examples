# Use cases

Tag index for folders in this catalog. Deep narrative lives in each folder README (including the `## For AI assistants` block).

| Tag | Meaning | Folders |
|---|---|---|
| `monolith-to-services` | Modular monolith ↔ remote via config | [`gc-modular-monolith-with-ddd`](./gc-modular-monolith-with-ddd/) |
| `topology-flip` | Explicit in-process ↔ remote or host retarget proof | [`gc-modular-monolith-with-ddd`](./gc-modular-monolith-with-ddd/) · [`gc-online-boutique`](./gc-online-boutique/) · [`gc-online-boutique-currency`](./gc-online-boutique-currency/) · [`gc-full-stack-fastapi-template`](./gc-full-stack-fastapi-template/) · [`gc-modular-monolith-payments-py`](./gc-modular-monolith-payments-py/) · [`gc-spring-petclinic-node-bff`](./gc-spring-petclinic-node-bff/) · [`gc-online-boutique-recs-email`](./gc-online-boutique-recs-email/) · [`gc-php-node-fixture`](./gc-php-node-fixture/) · [`gc-ruby-dotnet-fixture`](./gc-ruby-dotnet-fixture/) · [`gc-php-java-fixture`](./gc-php-java-fixture/) |
| `dotnet-dotnet` | .NET Receiver → .NET Caller | [`gc-modular-monolith-with-ddd`](./gc-modular-monolith-with-ddd/) · [`gc-online-boutique`](./gc-online-boutique/) |
| `in-place` | Original tree converted (not additive `src/Graft/`) | [`gc-online-boutique`](./gc-online-boutique/) · [`gc-online-boutique-currency`](./gc-online-boutique-currency/) · [`gc-full-stack-fastapi-template`](./gc-full-stack-fastapi-template/) · [`gc-spring-petclinic-microservices`](./gc-spring-petclinic-microservices/) |
| `dotnet-python` | .NET Receiver → Python 3 Caller | [`gc-modular-monolith-payments-py`](./gc-modular-monolith-payments-py/) |
| `cross-language` | Receiver language ≠ Caller language | [`gc-modular-monolith-payments-py`](./gc-modular-monolith-payments-py/) · [`gc-spring-petclinic-node-bff`](./gc-spring-petclinic-node-bff/) · [`gc-php-node-fixture`](./gc-php-node-fixture/) · [`gc-ruby-dotnet-fixture`](./gc-ruby-dotnet-fixture/) · [`gc-php-java-fixture`](./gc-php-java-fixture/) |
| `language-coverage-fixture` | First-party matrix cell only — **not** a migration | [`gc-php-node-fixture`](./gc-php-node-fixture/) · [`gc-ruby-dotnet-fixture`](./gc-ruby-dotnet-fixture/) · [`gc-php-java-fixture`](./gc-php-java-fixture/) |
| `vs-trpc` | Fair same-TS / tRPC comparison | *(none — `gc-create-t3-turbo` quarantined 2026-12-16)* |
| `mcp-exposure` | Gateway `/mcp` tools from static Receiver methods (url-only client) | *(none — `gc-create-t3-turbo` quarantined 2026-12-16)* |
| `ai-agent-tools` | Agent-facing MCP / tool-call proof pack | *(none — `gc-create-t3-turbo` quarantined 2026-12-16)* |
| `vs-grpc` | Proto / stub contrast | [`gc-online-boutique`](./gc-online-boutique/) · [`gc-online-boutique-currency`](./gc-online-boutique-currency/) · [`gc-online-boutique-recs-email`](./gc-online-boutique-recs-email/) |
| `vs-rest` | OpenAPI / HTTP control contrast (ephemeral upstream OK) | [`gc-full-stack-fastapi-template`](./gc-full-stack-fastapi-template/) |
| `python-python` | Same-stack Python 3 (pip Caller) | [`gc-online-boutique-recs-email`](./gc-online-boutique-recs-email/) · [`gc-full-stack-fastapi-template`](./gc-full-stack-fastapi-template/) |
| `pip-import-discipline` | pip Graft + Receiver import/init side-effect notes | [`gc-online-boutique-recs-email`](./gc-online-boutique-recs-email/) |
| `node-node` | Same-stack Node.js | [`gc-online-boutique-currency`](./gc-online-boutique-currency/) |
| `typescript` | TypeScript / npm Graft story | *(none — `gc-create-t3-turbo` quarantined 2026-12-16)* |
| `spring-cloud` | Spring Cloud / Feign / discovery / WebClient glue | [`gc-spring-petclinic-microservices`](./gc-spring-petclinic-microservices/) · [`gc-spring-petclinic-node-bff`](./gc-spring-petclinic-node-bff/) |
| `feign-rest` | REST client glue contrast (WebClient/Feign-class) | [`gc-spring-petclinic-microservices`](./gc-spring-petclinic-microservices/) · [`gc-spring-petclinic-node-bff`](./gc-spring-petclinic-node-bff/) |
| `java-java` | Same-stack Java/JVM | [`gc-spring-petclinic-microservices`](./gc-spring-petclinic-microservices/) |
| `java-node` | Java/JVM Receiver → Node.js Caller | [`gc-spring-petclinic-node-bff`](./gc-spring-petclinic-node-bff/) |
| `eshop` | .NET eShop-style / Payments HTTP service glue | [`gc-modular-monolith-payments-py`](./gc-modular-monolith-payments-py/) |
| `fe-to-be` | Frontend / BFF → backend | [`gc-full-stack-fastapi-template`](./gc-full-stack-fastapi-template/) · [`gc-spring-petclinic-node-bff`](./gc-spring-petclinic-node-bff/) · [`gc-php-node-fixture`](./gc-php-node-fixture/) _(fixture only)_ |
| `openapi-replace` | OpenAPI / HTTP client glue contrast | [`gc-full-stack-fastapi-template`](./gc-full-stack-fastapi-template/) _(items in-place; React OpenAPI deferred)_ |
| `python-node` | Python 3 Receiver → Node.js Caller | _(none currently — FastAPI rebuild is python-python; React OpenAPI deferred)_ |
| `php-node` | PHP Receiver → Node.js Caller (**fixture**, not migration) | [`gc-php-node-fixture`](./gc-php-node-fixture/) |
| `composer-npm` | Composer Receiver → npm Graft Caller (**fixture**) | [`gc-php-node-fixture`](./gc-php-node-fixture/) |
| `polyglot` | Multi-runtime demo (surgical OK) | [`gc-modular-monolith-payments-py`](./gc-modular-monolith-payments-py/) · [`gc-online-boutique-recs-email`](./gc-online-boutique-recs-email/) · [`gc-php-node-fixture`](./gc-php-node-fixture/) · [`gc-ruby-dotnet-fixture`](./gc-ruby-dotnet-fixture/) · [`gc-php-java-fixture`](./gc-php-java-fixture/) |
| `ruby-dotnet` | Ruby Receiver → .NET Caller (**fixture**, not migration) | [`gc-ruby-dotnet-fixture`](./gc-ruby-dotnet-fixture/) |
| `rubygems-require-normalization` | Gem name ≠ require name (hyphen vs underscore) | [`gc-ruby-dotnet-fixture`](./gc-ruby-dotnet-fixture/) |
| `php-java` | PHP Receiver → Java Caller (**fixture**, not migration) | [`gc-php-java-fixture`](./gc-php-java-fixture/) |
| `composer-maven` | Composer Receiver → Maven Graft Caller (**fixture**) | [`gc-php-java-fixture`](./gc-php-java-fixture/) |
| `java-php` | Java Receiver → PHP Caller reverse smoke (**fixture**) | [`gc-php-java-fixture`](./gc-php-java-fixture/) |

## Footnotes

- [`gc-spring-petclinic-microservices`](./gc-spring-petclinic-microservices/) is **`in-place`** (customers+visits). It is **not** listed under `topology-flip` until the Project Key Maven/npm Caller feed serves its Spring Boot shade Receivers (remote host retarget / inmemory↔remote N/A — see folder `benchmarks/SPEED.md`).

## Quarantine — create-t3-turbo (vs-tRPC)

`gc-create-t3-turbo` is **quarantined (2026-12-16)**: Day-4 was an additive Graft fixture beside untouched tRPC (in-memory store, `*Json` APIs, Node fixtures). Boss in-place rebuild aborted — real callers are Next/Expo browser tRPC hooks; persistence is Vercel Postgres; no upstream post tests; keeping full turbo requires inventing architecture. Do **not** cite as a completed migration. Gap filed for Michał.
