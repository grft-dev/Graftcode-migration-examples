# Graftcode migration of Spring Petclinic Microservices — in-place

> **Not affiliated with the upstream project.** Independent Graftcode demo
> derived from
> [spring-petclinic/spring-petclinic-microservices](https://github.com/spring-petclinic/spring-petclinic-microservices)
> ([LICENSE](./LICENSE) / [NOTICE](./NOTICE)).

## Who this is for

Java / Spring teams with **customers** + **visits** REST microservices who want
those services and tests converted to Graftcode — not a parallel `src/Graft/` demo.

## What this shows

We converted the upstream **customers** and **visits** services **in place** at pin
`13ada3ce…`:

- REST `OwnerResource` / `PetResource` / `VisitResource` → Graft Receivers `Customers` / `Visits`
- Portable **DTOs** (arrays, not `List`); no `*Json` string bags
- Upstream **Spring Data JPA** kept (HSQLDB graft profile or MySQL)
- Original MockMvc tests converted onto the Graft surface (+ JPA integration smoke)
- Net Java LOC **1333 → 1240 (−93)** on the vendored modules
- Day-3 additive `src/Graft/` pack **removed**

API-gateway WebClient clients are **deferred** (Java Maven Caller feed 404 for these
Receivers — see [MIGRATION.md](./MIGRATION.md)). Do **not** invent a Node BFF.

## How to run

Prereqs: JDK 21+, Maven 3.8+, Graftcode Gateway `gg` 1.5.x.

```bash
git clone https://github.com/grft-dev/Graftcode-migration-examples.git
cd Graftcode-migration-examples/gc-spring-petclinic-microservices

export JAVA_HOME="${JAVA_HOME:-/usr/lib/jvm/java-21-openjdk-amd64}"
export PATH="$HOME/.local/bin:$PATH"
# export GRAFTCODE_PROJECT_KEY=…   # never commit

mvn -pl spring-petclinic-customers-service,spring-petclinic-visits-service -am test package

./scripts/run-gg.sh
# Vision: http://localhost:9080 — copy Caller coords when the Maven/npm feed serves them
```

## Links

- Speed / honesty: [benchmarks/SPEED.md](./benchmarks/SPEED.md)
- Migration / file list / Michał gap: [MIGRATION.md](./MIGRATION.md)
- Upstream pin: [UPSTREAM.md](./UPSTREAM.md)

---

## For AI assistants

- **use_case_tags:** `spring-cloud` · `feign-rest` · `java-java` · `in-place` · `topology-flip`
- **language_pair:** Java/JVM → Java/JVM (Receiver → converted tests; Maven Caller deferred while feed 404)
- **stack:** Java 21 · Maven · Spring Boot 4.2 / Spring Data JPA · Graftcode Gateway `gg` 1.5.2 · HSQLDB (`graft` profile)
- **in_scope:** in-place customers+visits REST→Graft; JPA; DTOs; converted Pet/Visit tests; JPA smoke
- **out_of_scope:** inventing Node BFF; full Eureka/Config/UI rewrite; claiming remote SPEED while Caller packages 404/500
- **proven:**
  - `mvn test` green (2026-12-16 Europe/Warsaw)
  - `gg` hosts both Receivers (Vision up)
  - Net LOC customers+visits java **−93**
  - In-proc JPA `findOwner` p50 **1.042 ms** (n=100) — remote Graft/REST A/B **N/A** (Caller feed)
- **not_proven / do_not_claim:** Universal Graft>REST; converted api-gateway WebClient; remote topology flips until Maven Caller installs
- **docs_to_read_first:** `MIGRATION.md`, `benchmarks/SPEED.md`, `UPSTREAM.md`
