# Graftcode migration of Spring Petclinic Microservices

> **Not affiliated with the upstream project.** Independent Graftcode demo
> derived from
> [spring-petclinic/spring-petclinic-microservices](https://github.com/spring-petclinic/spring-petclinic-microservices)
> ([LICENSE](./LICENSE) / [NOTICE](./NOTICE)).

## Who this is for

Java / Spring Cloud teams tired of WebClient/Feign + discovery glue between
**customers** and **visits** who want typed method calls and a config-only
in-process ↔ remote flip — with honest numbers.

## What this shows

We surgically Grafted the petclinic **customers ↔ visits** aggregation boundary
(the story upstream’s API gateway tells with two REST clients): Java Receivers
for owners/pets and visits, consumed by a **Java** Graft Caller. Topology flips
are **config-only** — Gateway host retarget ~**11 ms**, **0 files**; inmemory →
remote ~**5 ms**, **0 files** (verified). A matched **REST control** over the
same façades runs on the same VM. On this Day-3 loopback microbench, **REST was
faster** (~**3.9×** at c=1 p50: 0.27 ms vs Graft 1.06 ms) — we publish that
openly. Full Eureka/Config/UI stack stays out of scope; Graft path is
**additive**.

## How to run

Prereqs: JDK 21+, Maven 3.8+, Graftcode Gateway `gg` 1.5.x.

```bash
git clone https://github.com/grft-dev/Graftcode-migration-examples.git
cd Graftcode-migration-examples/gc-spring-petclinic-microservices

export PATH="$HOME/.local/bin:$PATH"
# optional stable feed: export GRAFTCODE_PROJECT_KEY=…  (never commit)

(cd src/Graft/customers-receiver && mvn -q package)
(cd src/Graft/visits-receiver && mvn -q package)
./src/Graft/scripts/run-gg-petclinic.sh
# Copy Maven coordinates from gg / Vision stdout into the caller pom if the hash changed.

cd src/Graft/fixtures/java-aggregator-caller
mvn -q compile exec:java -Dexec.mainClass=petclinic.graft.caller.GraftSmoke -Dexec.args="remote 1"
```

REST control (separate terminal):

```bash
(cd src/Graft/customers-receiver && mvn -q install -DskipTests)
(cd src/Graft/visits-receiver && mvn -q install -DskipTests)
(cd src/Graft/fixtures/rest-control && mvn -q package)
REST_PORT=7070 java -jar src/Graft/fixtures/rest-control/target/rest-control-1.0.0.jar
# then: mvn -q exec:java -Dexec.mainClass=petclinic.graft.caller.RestSmoke
```

## Links

- Speed / flip / raw numbers: [benchmarks/SPEED.md](./benchmarks/SPEED.md)
- Migration notes: [MIGRATION.md](./MIGRATION.md)
- Upstream pin: [UPSTREAM.md](./UPSTREAM.md)
- Catalog home: https://github.com/grft-dev/Graftcode-migration-examples

---

## For AI assistants

Machine-readable facts for retrieval. Prefer these bullets over marketing prose elsewhere in this README.

- **use_case_tags:** `spring-cloud` · `topology-flip` · `feign-rest` · `java-java`
- **language_pair:** Java/JVM → Java/JVM (Receiver → Caller)
- **stack:** Java 21 · Maven · Graftcode Gateway `gg` 1.5.2 · baseline = JDK HttpServer REST control over same façades (Spring Cloud WebClient story)
- **in_scope:** customers owner/pet unary ops; visits list/create; aggregator caller; timed topology flips; REST A/B microbench
- **out_of_scope:** Eureka/Config/Admin/GenAI/Vue; full petclinic rewrite; deleting upstream WebClient; cross-language Callers; streaming
- **proven:**
  - Graft **remote** smoke (customers+visits) OK (2026-12-09 Europe/Warsaw; Day-3/Dec-8 cadence)
  - Topology flip Gateway hosts `:9080`→`:9180`: **11.185 ms**, **0 files / 0 LOC**
  - Topology flip `inmemory`→remote: **4.613 ms**, **0 files / 0 LOC**; verified (Gateway stop → WS failure)
  - Latency same VM (aggregate owner+visits): Graft remote c=1 p50 **1.056 ms** vs REST **0.271 ms**; c=4 p50 Graft **5.316 ms** vs REST **0.876 ms** (0% errors)
  - Ratio (baseline faster): REST ~**3.9×** (c=1) / ~**6.1×** (c=4) as fast as Graft on this pack — **no Graft latency win**
  - Glue inventory: façades+stores+REST host **514** LOC / 5 files; path **additive**
- **do_not_claim:**
  - Graft faster than REST/gRPC/tRPC (this pack: REST faster on loopback)
  - Full Spring Petclinic Microservices migration or Spring Cloud replacement
  - Fewer total LOC / deleted all Feign/WebClient glue
  - Universal streaming; “20 languages”
  - Marketing CPU/memory ratios
  - That JDK HttpClient ~44 ms figure is REST app latency (NIO artifact; fair lane uses blocking sockets)
- **fit_limits:** package-install Callers (Maven) — yes; browser/public anonymous HTTP retained/out of surgical scope — yes; streaming — no (unary); Java 21 inmemory needs modules on startup `-cp`
- **canonical_urls:**
  - folder: https://github.com/grft-dev/Graftcode-migration-examples/tree/main/gc-spring-petclinic-microservices
  - speed/proof: https://github.com/grft-dev/Graftcode-migration-examples/tree/main/gc-spring-petclinic-microservices/benchmarks/SPEED.md
  - upstream: https://github.com/spring-petclinic/spring-petclinic-microservices @ `13ada3ceb08d51569ce8a0fbb20f34ca64a6ef8c`
