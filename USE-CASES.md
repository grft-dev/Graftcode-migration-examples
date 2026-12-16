# Use cases

Tag index for folders in this catalog. Deep narrative lives in each folder README (including the `## For AI assistants` block).

| Tag | Meaning | Folders |
|---|---|---|
| `monolith-to-services` | Modular monolith ↔ remote via config | *(none — `gc-modular-monolith-with-ddd` quarantined 2026-12-16)* |
| `topology-flip` | Explicit in-process ↔ remote or host retarget proof | [`gc-online-boutique`](./gc-online-boutique/) · [`gc-online-boutique-currency`](./gc-online-boutique-currency/) · [`gc-create-t3-turbo`](./gc-create-t3-turbo/) · [`gc-spring-petclinic-microservices`](./gc-spring-petclinic-microservices/) · [`gc-full-stack-fastapi-template`](./gc-full-stack-fastapi-template/) · [`gc-modular-monolith-payments-py`](./gc-modular-monolith-payments-py/) · [`gc-spring-petclinic-node-bff`](./gc-spring-petclinic-node-bff/) · [`gc-online-boutique-recs-email`](./gc-online-boutique-recs-email/) · [`gc-php-node-fixture`](./gc-php-node-fixture/) · [`gc-ruby-dotnet-fixture`](./gc-ruby-dotnet-fixture/) |
| `dotnet-dotnet` | .NET Receiver → .NET Caller | *(none quarantined — was [`gc-modular-monolith-with-ddd`](./gc-modular-monolith-with-ddd/))* |
| `dotnet-python` | .NET Receiver → Python 3 Caller | [`gc-modular-monolith-payments-py`](./gc-modular-monolith-payments-py/) |
| `cross-language` | Receiver language ≠ Caller language | [`gc-online-boutique`](./gc-online-boutique/) · [`gc-online-boutique-currency`](./gc-online-boutique-currency/) · [`gc-full-stack-fastapi-template`](./gc-full-stack-fastapi-template/) · [`gc-modular-monolith-payments-py`](./gc-modular-monolith-payments-py/) · [`gc-spring-petclinic-node-bff`](./gc-spring-petclinic-node-bff/) · [`gc-php-node-fixture`](./gc-php-node-fixture/) · [`gc-ruby-dotnet-fixture`](./gc-ruby-dotnet-fixture/) |
| `vs-trpc` | Fair same-TS / tRPC comparison | [`gc-create-t3-turbo`](./gc-create-t3-turbo/) |
| `mcp-exposure` | Gateway `/mcp` tools from static Receiver methods (url-only client) | [`gc-create-t3-turbo`](./gc-create-t3-turbo/) · [`gc-full-stack-fastapi-template`](./gc-full-stack-fastapi-template/) |
| `ai-agent-tools` | Agent-facing MCP / tool-call proof pack | [`gc-create-t3-turbo`](./gc-create-t3-turbo/) · [`gc-full-stack-fastapi-template`](./gc-full-stack-fastapi-template/) |
| `vs-grpc` | Proto / stub contrast | [`gc-online-boutique`](./gc-online-boutique/) · [`gc-online-boutique-currency`](./gc-online-boutique-currency/) · [`gc-online-boutique-recs-email`](./gc-online-boutique-recs-email/) |
| `python-python` | Same-stack Python 3 (pip Caller) | [`gc-online-boutique-recs-email`](./gc-online-boutique-recs-email/) |
| `pip-import-discipline` | pip Graft + Receiver import/init side-effect notes | [`gc-online-boutique-recs-email`](./gc-online-boutique-recs-email/) |
| `node-dotnet` | Node.js Receiver → .NET Caller | [`gc-online-boutique-currency`](./gc-online-boutique-currency/) |
| `node-node` | Same-stack Node.js | [`gc-create-t3-turbo`](./gc-create-t3-turbo/) |
| `typescript` | TypeScript / npm Graft story | [`gc-create-t3-turbo`](./gc-create-t3-turbo/) |
| `spring-cloud` | Spring Cloud / Feign / discovery / WebClient glue | [`gc-spring-petclinic-microservices`](./gc-spring-petclinic-microservices/) · [`gc-spring-petclinic-node-bff`](./gc-spring-petclinic-node-bff/) |
| `feign-rest` | REST client glue contrast (WebClient/Feign-class) | [`gc-spring-petclinic-microservices`](./gc-spring-petclinic-microservices/) · [`gc-spring-petclinic-node-bff`](./gc-spring-petclinic-node-bff/) |
| `java-java` | Same-stack Java/JVM | [`gc-spring-petclinic-microservices`](./gc-spring-petclinic-microservices/) |
| `java-node` | Java/JVM Receiver → Node.js Caller | [`gc-spring-petclinic-node-bff`](./gc-spring-petclinic-node-bff/) |
| `eshop` | .NET eShop-style / Payments HTTP service glue | [`gc-modular-monolith-payments-py`](./gc-modular-monolith-payments-py/) |
| `fe-to-be` | Frontend / BFF → backend | [`gc-full-stack-fastapi-template`](./gc-full-stack-fastapi-template/) · [`gc-spring-petclinic-node-bff`](./gc-spring-petclinic-node-bff/) · [`gc-php-node-fixture`](./gc-php-node-fixture/) |
| `openapi-replace` | OpenAPI / HTTP client glue contrast | [`gc-full-stack-fastapi-template`](./gc-full-stack-fastapi-template/) |
| `python-node` | Python 3 Receiver → Node.js Caller | [`gc-full-stack-fastapi-template`](./gc-full-stack-fastapi-template/) |
| `php-node` | PHP Receiver → Node.js Caller | [`gc-php-node-fixture`](./gc-php-node-fixture/) |
| `composer-npm` | Composer Receiver → npm Graft Caller | [`gc-php-node-fixture`](./gc-php-node-fixture/) |
| `polyglot` | Multi-runtime demo (surgical OK) | [`gc-online-boutique`](./gc-online-boutique/) · [`gc-online-boutique-currency`](./gc-online-boutique-currency/) · [`gc-modular-monolith-payments-py`](./gc-modular-monolith-payments-py/) · [`gc-online-boutique-recs-email`](./gc-online-boutique-recs-email/) · [`gc-php-node-fixture`](./gc-php-node-fixture/) · [`gc-ruby-dotnet-fixture`](./gc-ruby-dotnet-fixture/) |
| `ruby-dotnet` | Ruby Receiver → .NET Caller | [`gc-ruby-dotnet-fixture`](./gc-ruby-dotnet-fixture/) |
| `rubygems-require-normalization` | Gem name ≠ require name (hyphen vs underscore) | [`gc-ruby-dotnet-fixture`](./gc-ruby-dotnet-fixture/) |

## Quarantine — modular monolith (.NET)

`gc-modular-monolith-with-ddd` is **quarantined (2026-12-16)**: Day-1 was an additive Graft fixture beside untouched `IPaymentsModule` / `IEventsBus`. Boss in-place rebuild aborted — real cross-module boundary is events, not REST/gRPC; net-LOC-negative conversion not achievable without architecture invention. Do **not** cite as a completed migration. Gap filed for Michał.