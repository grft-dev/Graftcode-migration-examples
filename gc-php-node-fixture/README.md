# Graftcode language-coverage fixture: PHP catalog-quote (Node BFF)

> **Not a migration.** First-party MIT **language-coverage fixture** for the
> PHP → Node matrix cell — not affiliated with Bagisto or any third-party PHP
> storefront. Bagisto deferred (public REST boundary). See [LICENSE](./LICENSE) /
> [NOTICE](./NOTICE).

## Who this is for

Internal / matrix readers who need proof that a **PHP** Composer Receiver can be
consumed from a **Node.js** npm Graft Caller (config-only topology flip + honest
REST A/B). Do **not** present this pack as converting a real upstream app.

## What this shows

A small **PHP** `CatalogQuoteReceiver` (Composer) hosted by Gateway and consumed
from a **Node.js** Caller via an npm Graft. Topology flips are **config-only** —
inmemory→remote ~**0.13 s**, **0 files**; Gateway host retarget ~**0.11 s**,
**0 files**. A matched **REST control** over the same façade runs on the same
VM. On this fair loopback microbench, **REST was faster** (~**2.1×** at c=1 and
c=4 p50) — we publish that openly. Wide catalog ids cross as **strings**
(`getWideCatalogIdString`). Path is **additive** first-party code — **not** an
in-place conversion.

## How to run

Prereqs: PHP 8.1+ CLI + Composer (for the package), **ZTS PHP embed**
`libphp.so` (Hypertube/Gateway — e.g. PHP 8.5 built with `--enable-zts
--enable-embed=shared`), Node.js 22+, Graftcode Gateway `gg` 1.5.x.

```bash
git clone https://github.com/grft-dev/Graftcode-migration-examples.git
cd Graftcode-migration-examples/gc-php-node-fixture

export PATH="$HOME/.local/bin:$PATH"
export HYPERTUBE_PHP_RUNTIME_PATH=/opt/php/8.5/lib/libphp.so   # ZTS embed
# optional stable feed: export GRAFTCODE_PROJECT_KEY=…  (never commit)
# optional inmemory: export HYPERTUBE_KEY=…  # docs quick-start sample — NOT Project Key

(cd src/Graft/catalog-quote-receiver && composer install --no-dev)
./src/Graft/scripts/run-gg-catalog.sh
# Copy npm install --registry … @graft/packagist-… line from gg / Vision stdout.

cd src/Graft/fixtures/node-bff-caller
npm install
npm install --registry https://grft.dev/<id>__graftcode @graft/packagist-…@1.0.0
npm install hypertube-binaries@^3.2.3
node smoke.mjs remote
# node smoke.mjs inmemory
```

REST control (separate terminal):

```bash
./src/Graft/scripts/run-rest-control.sh
# then: node rest-bench.mjs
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
- **use_case_tags:** `language-coverage-fixture` · `cross-language` · `fe-to-be` · `topology-flip` · `php-node` · `composer-npm` · `polyglot`
- **language_pair:** PHP → Node.js (Receiver → Caller)
- **stack:** PHP 8.5 ZTS embed (`libphp.so`) · PHP 8.3 NTS CLI (REST) · Composer · Node.js 22+ · npm · Graftcode Gateway `gg` 1.5.2 · baseline = PHP built-in HTTP + Node raw-socket client over same façade
- **in_scope:** catalog quote unary ops; Node BFF caller; timed topology flips; REST A/B microbench; wide-id string encoding
- **out_of_scope:** claiming this is a migration; Bagisto / public storefront; streaming; Go; deleting a prior HTTP API (fixture is additive); in-place upstream conversion
- **proven:**
  - Graft **remote** + **inmemory** smoke (Node→PHP) OK (2026-12-16 Europe/Warsaw; Day-10/Dec-15 cadence)
  - Topology flip inmemory→remote: **0.125 s**, **0 files / 0 LOC**; reverse **1.169 s**; Gateway host `:9080`→`:9180` **0.114 s**, 0 files
  - Latency same VM: Graft remote c=1 p50 **0.446 ms** vs REST **0.212 ms**; c=4 p50 Graft **1.207 ms** vs REST **0.575 ms** (0% errors); Graft inmemory c=1 p50 **0.185 ms**
  - Ratio (baseline faster): REST ~**2.1×** (c=1) / ~**2.1×** (c=4) as fast as Graft on this pack — **no Graft latency win**
  - Glue inventory: façade+store+REST host **176** LOC / 3 files; path **additive**
  - `getWideCatalogIdString` returns digit **string** (safe for JS above 2^53−1)
- **do_not_claim:**
  - That this folder is a **migration** or in-place conversion of an upstream app
  - Graft faster than REST on this pack
  - Bagisto or full PHP ecommerce migration
  - Fewer total LOC / deleted all REST glue
  - That wide integers are safe as JS `number`
  - Universal streaming; “20 languages”; Go support
  - Marketing CPU/memory ratios
  - That Node `fetch`/`http.request` ~44 ms figure is REST app latency (localhost artifact; fair lane uses raw sockets)
  - That distro NTS `php-cli` alone hosts PHP Receivers in Gateway (needs ZTS `libphp.so`)
- **fit_limits:** package-install Callers (npm) — yes; Bagisto public HTTP — deferred; streaming — no (unary); inmemory needs Hypertube + ZTS `libphp.so` + Composer module path; free registry churns without Project Key
- **canonical_urls:**
  - folder: https://github.com/grft-dev/Graftcode-migration-examples/tree/main/gc-php-node-fixture
  - speed/proof: https://github.com/grft-dev/Graftcode-migration-examples/tree/main/gc-php-node-fixture/benchmarks/SPEED.md
  - upstream: first-party MIT fixture (Bagisto deferred) — see UPSTREAM.md
