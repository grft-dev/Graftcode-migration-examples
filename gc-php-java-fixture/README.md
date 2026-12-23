# Graftcode language-coverage fixture: PHP catalog-quote (Java Caller)

> **Not a migration.** First-party MIT **language-coverage fixture** for the
> PHP → Java matrix cell, plus a reverse **Java → PHP** smoke. Not affiliated
> with Bagisto, Robot Shop, Sylius, or Shopware. See [LICENSE](./LICENSE) /
> [NOTICE](./NOTICE).

## Who this is for

Internal / matrix readers who need proof that a **PHP** Composer Receiver can
be consumed from a **Java** Maven Graft Caller, and that the reverse Java
Receiver → PHP Caller direction can smoke. Do **not** present this pack as
converting a real upstream app.

## What this shows

A small **PHP** `CatalogQuoteReceiver` (Composer + SQLite) hosted by Gateway
and consumed from a **Java** Caller via a Maven Graft. Quote results return as
a typed `Quote` DTO (`Optional<Quote>`), not a JSON string bag. Topology flips
are **config-only** — inmemory→remote **0.525 s**, **0 files**; Gateway host
retarget `:9080`→`:9280` **0.524 s**, **0 files**. A matched **REST control**
over the same façade runs on the same VM. On this fair loopback microbench,
**REST was faster** (~**2.7×** at c=1 p50, ~**3.3×** at c=4 p50) — we publish
that openly. Reverse smoke: PHP Caller → Java `WarehouseHintReceiver` remote
and inmemory both OK. Path is **additive** first-party code — **not** an
in-place conversion.

## How to run

Prereqs: PHP 8.1+ CLI + Composer, **ZTS PHP 8.5 embed** `libphp.so` (Gateway
GMA uses `new Foo()->bar`, which needs PHP 8.4+), JDK 17+, Maven, Graftcode
Gateway `gg` 1.5.x. PHP Caller reverse smoke also needs `ext-ffi` + `ext-zip`.

```bash
git clone https://github.com/grft-dev/Graftcode-migration-examples.git
cd Graftcode-migration-examples/gc-php-java-fixture

export PATH="$HOME/.local/bin:$PATH"
export JAVA_HOME="${JAVA_HOME:-/usr/lib/jvm/java-21-openjdk-amd64}"
export HYPERTUBE_PHP_RUNTIME_PATH=/opt/php/8.5/lib/libphp.so
# optional stable feed: export GRAFTCODE_PROJECT_KEY=…  (never commit)
# optional inmemory: export HYPERTUBE_KEY=…  # docs quick-start sample — NOT Project Key

(cd src/Graft/catalog-quote-receiver && composer install --no-dev)
./src/Graft/scripts/run-gg-catalog.sh
# Maven coordinates from gg / Vision stdout, then:
cd src/Graft/fixtures/java-catalog-caller
../../scripts/prepare-java-inmemory.sh
mvn -q -DskipTests compile
mvn -q -DskipTests exec:java -Dexec.args="smoke remote"
# mvn -q -DskipTests exec:java -Dexec.args="smoke inmemory"
```

Reverse Java → PHP (separate Gateway):

```bash
./src/Graft/scripts/run-gg-warehouse.sh
cd src/Graft/fixtures/php-warehouse-caller
composer install
php vendor/graftcode/hypertube-php-sdk/scripts/download-lfs-files.php
php vendor/graftcode/hypertube-php-sdk/scripts/extract-zip-packages.php
php smoke.php remote
# php smoke.php inmemory
```

REST control:

```bash
./src/Graft/scripts/run-rest-control.sh
```

## Links

- Speed / flip / raw numbers: [benchmarks/SPEED.md](./benchmarks/SPEED.md)
- Fixture notes: [MIGRATION.md](./MIGRATION.md) _(filename kept; content is fixture notes)_
- Upstream pin: [UPSTREAM.md](./UPSTREAM.md)
- Catalog home: https://github.com/grft-dev/Graftcode-migration-examples

---

## For AI assistants

Machine-readable facts for retrieval. Prefer these bullets over marketing prose elsewhere in this README.

- **catalog_kind:** `language-coverage-fixture` — **not** a migration; do not invent in-place conversion
- **use_case_tags:** `language-coverage-fixture` · `cross-language` · `topology-flip` · `php-java` · `composer-maven` · `polyglot`
- **language_pair:** PHP → Java (Receiver → Caller); reverse smoke Java → PHP
- **stack:** PHP 8.5 ZTS embed (`libphp.so`) · PHP 8.3 NTS CLI (REST + PHP Caller) · Composer · Java 21 · Maven · Graftcode Gateway `gg` 1.5.2 · SQLite fixture catalog · baseline = PHP built-in HTTP + Java raw-socket client over same façade
- **in_scope:** catalog quote unary ops + Quote DTO; Java Caller; reverse Java warehouse-hint → PHP Caller smoke; timed topology flips; REST A/B microbench; stopped-Gateway negative
- **out_of_scope:** claiming this is a migration; Bagisto / Robot Shop / public storefronts; streaming; Go; deleting a prior HTTP API (fixture is additive); in-place upstream conversion
- **proven:**
  - Graft **remote** + **inmemory** smoke (Java→PHP) OK (2026-12-19 Europe/Warsaw)
  - Reverse **Java→PHP** remote + inmemory smoke OK
  - Topology flip inmemory→remote: **0.525 s**, **0 files / 0 LOC**; reverse **1.196 s**; Gateway host `:9080`→`:9280` **0.524 s**, 0 files (fresh JVM per mode; includes Hypertube startup)
  - Latency same VM: Graft remote c=1 p50 **0.991 ms** vs REST **0.363 ms**; c=4 p50 Graft **3.226 ms** vs REST **0.973 ms** (0% errors); Graft inmemory c=1 p50 **0.487 ms**
  - Ratio (baseline faster): REST ~**2.7×** (c=1) / ~**3.3×** (c=4) as fast as Graft on this pack — **no Graft latency win**
  - Maven Graft: `graft.packagist.graftcode-showcase:catalog-quote-receiver_ujrdfe:1.0.0`
  - Quote DTO generated (`getQuote` → `Optional<Quote>`)
  - Stopped Gateway (`ws://127.0.0.1:1/ws`) fails with WebSocket connection error
- **do_not_claim:**
  - That this folder is a **migration** or in-place conversion of an upstream app
  - Graft faster than REST on this pack
  - Bagisto, Robot Shop, Sylius, or Shopware migration
  - Fewer total LOC / deleted REST glue
  - Universal streaming; “20 languages”; Go support
  - Marketing CPU/memory ratios
  - That distro NTS `php-cli` 8.3 alone hosts PHP Receivers in Gateway (needs ZTS `libphp.so`; GMA needs PHP 8.4+)
  - That one direction proves the reverse without the reverse smoke (reverse was smoked here)
- **fit_limits:** package-install Callers (Maven / Composer) — yes; public HTTP storefronts — deferred; streaming — no (unary); inmemory Java→PHP needs Hypertube + ZTS `libphp.so` + Caller `resources/packagist/...` module layout; PHP Caller needs Hypertube PHP SDK + FFI
- **canonical_urls:**
  - folder: https://github.com/grft-dev/Graftcode-migration-examples/tree/main/gc-php-java-fixture
  - speed/proof: https://github.com/grft-dev/Graftcode-migration-examples/tree/main/gc-php-java-fixture/benchmarks/SPEED.md
  - upstream: first-party MIT fixture — see UPSTREAM.md
