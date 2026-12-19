# Fixture notes — `gc-php-java-fixture` (not a migration)

> **Catalog kind:** `language-coverage-fixture`. This pack is **not** an in-place
> conversion of an upstream application. Do not invent a migration story for it.

## Fit disclosure

| Question | Answer |
|---|---|
| Pair | **PHP → Java** (Receiver → Caller); reverse smoke **Java → PHP** |
| Migration? | **No** — first-party additive fixture for matrix coverage |
| Package-install Callers? | Yes — Maven Graft `graft.packagist.graftcode-showcase:catalog-quote-receiver_ujrdfe` |
| Public anonymous HTTP retained? | N/A. REST control is a **fair baseline** over the same façade, not a migrated storefront. |
| Streaming? | No — unary only |
| Persistence | Fixture SQLite (`catalog.sqlite`, seeded at runtime). Not an upstream DB. |
| DTOs | `Catalog\Quote` public scalars; Java Caller sees `Optional<Quote>` |
| License | MIT first-party fixture |
| Why fixture? | Matrix Day-14: PHP↔Java credibility without a licensed OSS S2S boundary |

## OSS scan (2026-12-19)

No Apache/MIT/BSD app offered a real PHP Receiver ↔ Java Caller REST/gRPC
boundary that could be converted in place. Bagisto / Sylius / Shopware are
public REST. Robot Shop PHP ratings is nginx/browser HTTP; Java shipping never
calls PHP. Magento/PrestaShop/Oro/Akeneo licenses are not Apache/MIT/BSD.
See Project gap note for Michał.

## What we built

1. **PHP Composer Receiver** `CatalogQuoteReceiver` + SQLite `CatalogStore` + `Quote` DTO.
2. Host with `gg --runtime php` (needs **ZTS PHP 8.5** `libphp.so`; GMA uses PHP 8.4+ `new Foo()->bar`).
3. **Java Caller** installs the Maven Graft; same code for `inmemory` and `remote`.
4. **REST control** — PHP built-in server wrapping the same façade; Java raw-socket client.
5. **Reverse** Java `WarehouseHintReceiver` + PHP Composer Graft Caller smoke.

## Topology flip

| Flip | Wall | Files / LOC |
|---|---|---|
| inmemory → remote | **0.525 s** | **0 / 0** |
| remote → inmemory | **1.196 s** | **0 / 0** |
| Gateway host `:9080` → `:9280` | **0.524 s** | **0 / 0** |

Method: fresh Java process per mode (includes JVM/Hypertube startup). REST/gRPC
config-only flip: **N/A**.

## Honest speed (same VM)

| Lane | c=1 p50 | c=4 p50 |
|---|---|---|
| Graft remote | 0.991 ms | 3.226 ms |
| REST raw-socket | 0.363 ms | 0.973 ms |
| Graft inmemory | 0.487 ms | — |

On this pack **REST is ~2.7× / ~3.3× as fast as Graft** — publish that; do not
market a Graft latency win.

## Ops notes

- Distro `php-cli` 8.3 NTS cannot host PHP Receivers; GMA also fails on PHP 8.3 (`new ModuleAnalyzer()->analyze`).
- Java inmemory of PHP needs `resources/packagist/graftcode-showcase/catalog-quote-receiver` under the Caller (`prepare-java-inmemory.sh`).
- Inmemory needs docs-sample `HYPERTUBE_KEY`; gitignore `hypertube.lic`. Do **not** vendor native Hypertube payloads.
- PHP 8.5 inmemory DTO field reads emit `ReflectionProperty::setAccessible()` deprecation warnings; calls still succeed.
- Maven / Composer package ids come from Vision / `gg` stdout.
