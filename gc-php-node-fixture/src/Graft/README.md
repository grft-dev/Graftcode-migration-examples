# Graft layer — PHP catalog-quote → Node BFF (language-coverage fixture)

```text
catalog-quote-receiver/     # Composer package (Catalog\CatalogQuoteReceiver)
fixtures/node-bff-caller/   # Node smoke / bench / flip / rest-bench
fixtures/rest-control/      # PHP built-in HTTP control
scripts/run-gg-catalog.sh
scripts/run-rest-control.sh
```

Host:

```bash
export PATH="$HOME/.local/bin:$PATH"
export HYPERTUBE_PHP_RUNTIME_PATH=/opt/php/8.5/lib/libphp.so  # ZTS embed required
# optional: GRAFTCODE_PROJECT_KEY for stable registry
(cd catalog-quote-receiver && composer install --no-dev)
./scripts/run-gg-catalog.sh
```

Install the npm line printed by `gg` / Vision into `fixtures/node-bff-caller`, then:

```bash
cd fixtures/node-bff-caller
npm install
npm install hypertube-binaries@^3.2.3   # needed for inmemory
node smoke.mjs remote
# HYPERTUBE_KEY=… from docs quick-start (not Project Key)
node smoke.mjs inmemory
```
