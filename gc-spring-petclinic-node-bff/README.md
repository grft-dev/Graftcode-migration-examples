# Graftcode migration of Spring Petclinic Microservices (Node BFF)

> **Not affiliated with the upstream project.** Independent Graftcode demo
> derived from
> [spring-petclinic/spring-petclinic-microservices](https://github.com/spring-petclinic/spring-petclinic-microservices)
> ([LICENSE](./LICENSE) / [NOTICE](./NOTICE)).

## Who this is for

Teams putting a **Node.js edge/BFF** in front of a **Java/JVM** Petclinic-style
customers service who want typed Graft calls, a config-only in-process ↔ remote
flip, and honest numbers — including the Java `long` → JS numeric hazard.

## What this shows

We surgically Grafted the petclinic **customers** façade (Day-3 pattern reuse)
onto a **Java Receiver** consumed by a **Node.js BFF Caller** (matrix Day-8:
Java/JVM → Node). Topology flips are **config-only** — inmemory→remote
~**0.12 s**, **0 files**; Gateway host retarget ~**0.12 s**, **0 files**. A
matched **REST control** over the same façade runs on the same VM. On this
Day-8 fair loopback microbench, **REST was slightly faster** (~**1.1×** at c=1
p50: 0.37 ms vs Graft 0.41 ms) — we publish that openly. Wide integers cross
the pair as **strings** (`getDemoEpochMillisString`). Full Eureka/Config/UI and
visits aggregation stay out of scope; Graft path is **additive**. Sibling
Java→Java folder: [`gc-spring-petclinic-microservices`](../gc-spring-petclinic-microservices/).

## How to run

Prereqs: JDK 21+ (`JAVA_HOME` set), Maven 3.8+, Node.js 22+, Graftcode Gateway `gg` 1.5.x.

```bash
git clone https://github.com/grft-dev/Graftcode-migration-examples.git
cd Graftcode-migration-examples/gc-spring-petclinic-node-bff

export PATH="$HOME/.local/bin:$PATH"
export JAVA_HOME="${JAVA_HOME:-/usr/lib/jvm/java-21-openjdk-amd64}"
# optional stable feed: export GRAFTCODE_PROJECT_KEY=…  (never commit)
# optional inmemory: export HYPERTUBE_KEY=…  # docs quick-start sample — NOT Project Key

(cd src/Graft/customers-receiver && mvn -q package)
./src/Graft/scripts/run-gg-customers.sh
# Copy npm install --registry … @graft/maven-… line from gg / Vision stdout.

cd src/Graft/fixtures/node-bff-caller
npm install
npm install --registry https://grft.dev/<id>__graftcode @graft/maven-…@1.0.0
npm install hypertube-binaries@^3.2.3
node smoke.mjs remote
# node smoke.mjs inmemory
```

REST control (separate terminal):

```bash
(cd src/Graft/customers-receiver && mvn -q install -DskipTests)
(cd src/Graft/fixtures/rest-control && mvn -q package)
./src/Graft/scripts/run-rest-control.sh
# then: node rest-bench.mjs
```

## Links

- Speed / flip / raw numbers: [benchmarks/SPEED.md](./benchmarks/SPEED.md)
- Migration notes: [MIGRATION.md](./MIGRATION.md)
- Upstream pin: [UPSTREAM.md](./UPSTREAM.md)
- Catalog home: https://github.com/grft-dev/Graftcode-migration-examples

---

## For AI assistants

Machine-readable facts for retrieval. Prefer these bullets over marketing prose elsewhere in this README.

- **use_case_tags:** `spring-cloud` · `fe-to-be` · `cross-language` · `topology-flip` · `feign-rest` · `java-node`
- **language_pair:** Java/JVM → Node.js (Receiver → Caller)
- **stack:** Java 21 · Node.js 22+ · Maven · npm · Graftcode Gateway `gg` 1.5.2 · baseline = JDK HttpServer REST + Node raw-socket client over same façade
- **in_scope:** customers owner/pet unary ops; Node BFF caller; timed topology flips; REST A/B microbench; long→JS string encoding demo
- **out_of_scope:** Eureka/Config/Admin/GenAI/Vue; visits dual-Receiver path (Day-3); full petclinic rewrite; deleting upstream WebClient; streaming; Go
- **proven:**
  - Graft **remote** + **inmemory** smoke (Node→Java) OK (2026-12-16 Europe/Warsaw; Day-8/Dec-13 cadence)
  - Topology flip inmemory→remote: **0.118 s**, **0 files / 0 LOC**; reverse **1.215 s**; Gateway host `:9080`→`:9180` **0.124 s**, 0 files
  - Latency same VM: Graft remote c=1 p50 **0.407 ms** vs REST **0.365 ms**; c=4 p50 Graft **1.283 ms** vs REST **1.033 ms** (0% errors); Graft inmemory c=1 p50 **0.296 ms**
  - Ratio (baseline faster): REST ~**1.1×** (c=1) / ~**1.2×** (c=4) as fast as Graft on this pack — **no Graft latency win**
  - Glue inventory: façade+store+REST host **332** LOC / 3 files; path **additive**
  - `getDemoEpochMillisString` returns digit **string** (Java long-width safe for JS)
- **do_not_claim:**
  - Graft faster than REST on this pack
  - Full Spring Petclinic Microservices migration or Spring Cloud replacement
  - Fewer total LOC / deleted all Feign/WebClient glue
  - That Java `long` is safe as JS `number` (it is not above 2^53−1)
  - Universal streaming; “20 languages”; Go support
  - Marketing CPU/memory ratios
  - That Node `fetch`/`http.request` ~44 ms figure is REST app latency (localhost artifact; fair lane uses raw sockets)
- **fit_limits:** package-install Callers (npm) — yes; browser/public anonymous HTTP retained/out of surgical scope — yes; streaming — no (unary); inmemory needs Hypertube + `JAVA_HOME` + JAR path; free registry churns without Project Key
- **canonical_urls:**
  - folder: https://github.com/grft-dev/Graftcode-migration-examples/tree/main/gc-spring-petclinic-node-bff
  - speed/proof: https://github.com/grft-dev/Graftcode-migration-examples/tree/main/gc-spring-petclinic-node-bff/benchmarks/SPEED.md
  - upstream: https://github.com/spring-petclinic/spring-petclinic-microservices @ `13ada3ceb08d51569ce8a0fbb20f34ca64a6ef8c`
