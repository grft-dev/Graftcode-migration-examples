# Fixture notes — `gc-php-node-fixture` (not a migration)

> **Catalog kind:** `language-coverage-fixture`. This pack is **not** an in-place
> conversion of an upstream application. Do not invent a migration story for it.

## Fit disclosure

| Question | Answer |
|---|---|
| Pair | **PHP → Node.js** (Receiver → Caller) |
| Migration? | **No** — first-party additive fixture for matrix coverage |
| Package-install Callers? | Yes — npm Graft `@graft/packagist-…catalog-quote-receiver_…` |
| Public anonymous HTTP retained? | N/A for Bagisto (deferred). REST control is a **fair baseline** over the same façade, not a migrated storefront. |
| Streaming? | No — unary only |
| License | MIT first-party fixture |
| Why fixture? | Matrix Day-10: Composer credibility without a public-REST ecommerce boundary |

## What we built

1. **PHP Composer Receiver** `CatalogQuoteReceiver` + in-memory `CatalogStore` (portable string/bool/int/JSON-string surface).
2. Host with `gg --runtime php` (needs **ZTS** `libphp.so` via `HYPERTUBE_PHP_RUNTIME_PATH`).
3. **Node BFF Caller** installs the npm Graft; same code for `inmemory` and `remote`.
4. **REST control** — PHP built-in server wrapping the same façade; Node raw-socket client for fair loopback A/B.

## Topology flip

| Flip | Wall | Files / LOC |
|---|---|---|
| inmemory → remote | **0.125 s** | **0 / 0** |
| remote → inmemory | **1.169 s** | **0 / 0** |
| Gateway host `:9080` → `:9180` | **0.114 s** | **0 / 0** |

REST/gRPC config-only flip: **N/A** — needs new HTTP host + client base URL (documented, not timed as config-only).

## Glue LOC (additive)

Façade + store + REST host = **176 LOC / 3 files** (`glue-include-list.txt`). Path does **not** claim LOC reduction or migration of prior glue.

## Honest speed (same VM)

| Lane | c=1 p50 | c=4 p50 |
|---|---|---|
| Graft remote | 0.446 ms | 1.207 ms |
| REST raw-socket | 0.212 ms | 0.575 ms |
| Graft inmemory | 0.185 ms | — |

On this pack **REST is ~2.1× as fast as Graft** at both concurrencies — publish that; do not market a Graft latency win.

## Ops notes

- Distro `php-cli` (NTS) is **not** enough for Gateway/Hypertube PHP — build ZTS embed (`--enable-zts --enable-embed=shared`).
- Inmemory needs docs-sample `HYPERTUBE_KEY` + `hypertube-binaries` (npm) + ZTS `libphp.so`; gitignore `hypertube.lic`. Do **not** vendor native Hypertube payloads in-repo.
- npm package id includes long Packagist vendor/hash — Vision / `gg` stdout is source of truth.
- Node `fetch`/`http.request` ~44 ms localhost artifact — fair REST lane uses raw sockets.
