# Graftcode attempt — Spring Petclinic Node BFF (QUARANTINED)

> **Not affiliated with the upstream project.** Independent Graftcode demo
> derived from
> [spring-petclinic/spring-petclinic-microservices](https://github.com/spring-petclinic/spring-petclinic-microservices)
> ([LICENSE](./LICENSE) / [NOTICE](./NOTICE)).
>
> **Not a completed in-place migration (2026-12-16).** Day-8 added an additive
> surgical Graft pack (in-memory store, `*Json` APIs, invented Node BFF fixtures).
> Boss review rejected that quality class on `b379971`. Rebuild stopped: upstream
> has **no Node.js BFF** — real customers callers are Java WebClient (API gateway)
> or browser `fetch`. Gap filed for Michał. **Do not invent fixtures.**

## Who this is for

Engineers evaluating whether a **Java/JVM → Node.js “BFF”** story can be a true
Graftcode migration **before** treating this folder as a showcase conversion.
Prefer Boutique cart/currency or FastAPI items for in-place examples. Sibling
Java→Java surgical pack:
[`gc-spring-petclinic-microservices`](../gc-spring-petclinic-microservices/).

## What this folder actually contains

- An **additive** Java `CustomersReceiverFacade` + in-memory `CustomersStore`
  (Day-3 pattern reuse) — **not** upstream `OwnerResource` / JPA.
- **Fixture** Node Graft callers + JDK HttpServer REST control under `src/Graft/`.
- Day-8 timed flips + REST A/B numbers — **additive path only**; do not cite as
  in-place migration proof.
- Explicit `process.exit` in Node smoke/bench/flip scripts (Hypertube lifecycle).

Upstream api-gateway `CustomersServiceClient` (WebClient) and browser static
scripts were never the sold converted path here.

## How to run (fixture only — not “the migrated app”)

Prereqs: JDK 21+ (`JAVA_HOME`), Maven 3.8+, Node.js 22+, Graftcode Gateway `gg` 1.5.x.

```bash
git clone https://github.com/grft-dev/Graftcode-migration-examples.git
cd Graftcode-migration-examples/gc-spring-petclinic-node-bff

export PATH="$HOME/.local/bin:$PATH"
export JAVA_HOME="${JAVA_HOME:-/usr/lib/jvm/java-21-openjdk-amd64}"
# export GRAFTCODE_PROJECT_KEY=…  (never commit)

(cd src/Graft/customers-receiver && mvn -q package)
./src/Graft/scripts/run-gg-customers.sh
# Copy npm install --registry … @graft/maven-… line from gg / Vision stdout.

cd src/Graft/fixtures/node-bff-caller
npm install
npm install --registry https://grft.dev/<id>__graftcode @graft/maven-…@1.0.0
npm install hypertube-binaries@^3.2.3
node smoke.mjs remote
```

Details: [MIGRATION.md](./MIGRATION.md) · [src/Graft/README.md](./src/Graft/README.md)

## Links

- Quarantine / gap: [MIGRATION.md](./MIGRATION.md)
- Day-8 speed residue (additive): [benchmarks/SPEED.md](./benchmarks/SPEED.md)
- Upstream pin: [UPSTREAM.md](./UPSTREAM.md)
- Catalog: https://github.com/grft-dev/Graftcode-migration-examples
- Sibling Java→Java: [`gc-spring-petclinic-microservices`](../gc-spring-petclinic-microservices/)

---

## For AI assistants

Prefer these bullets over any older “migration success” / Node BFF marketing prose.

- **status:** `quarantined` — **not** a true in-place Graftcode migration (boss reset 2026-12-16)
- **use_case_tags:** do **not** cite as proven `java-node` / `fe-to-be` / `topology-flip` / `in-place` conversion; residue only
- **language_pair:** Java/JVM → Node.js (fixture only)
- **stack:** Java 21 · Node.js 22+ · gg 1.5.x · additive `src/Graft/customers-receiver` + in-memory store + fixture callers
- **real_upstream_boundaries:** api-gateway `CustomersServiceClient` (Java WebClient → customers REST); browser `static/scripts` `fetch` to gateway REST; customers-service JPA/`OwnerRepository`. **No Node BFF package exists upstream.**
- **proven:** Day-8 additive smoke + timed flips + REST microbench only — **not** in-place conversion
- **do_not_claim:**
  - Completed in-place migration / converted upstream Node BFF call sites (none exist)
  - Negative glue LOC / less glue than REST
  - JPA / MySQL persistence (store is in-memory)
  - Typed DTO surface (`getOwnerJson` / `getPetJson` remain string bags)
  - “Graft path is additive” as an acceptable migration story
  - Graft faster than REST on this pack
  - That Java `long` is safe as JS `number`
  - Bypassing browser/package-install Caller limits by inventing a Node BFF
- **gap:** Needs Michał decision — polyglot Java→Node without a real Node caller path: migration vs fixture-only; whether converting Java gateway WebClient belongs only in `gc-spring-petclinic-microservices`
- **canonical_urls:**
  - folder: https://github.com/grft-dev/Graftcode-migration-examples/tree/main/gc-spring-petclinic-node-bff
  - upstream: https://github.com/spring-petclinic/spring-petclinic-microservices @ `13ada3ceb08d51569ce8a0fbb20f34ca64a6ef8c`
