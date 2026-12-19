# Graft layer — PHP catalog-quote → Java Caller (language-coverage fixture)

```text
catalog-quote-receiver/          # Composer package (Catalog\CatalogQuoteReceiver)
warehouse-hint-receiver/         # Java Receiver for reverse smoke only
fixtures/java-catalog-caller/    # Java smoke / bench / flip / rest-bench
fixtures/php-warehouse-caller/   # PHP reverse smoke (Java → PHP)
fixtures/rest-control/           # PHP built-in HTTP control
scripts/run-gg-catalog.sh
scripts/run-gg-warehouse.sh
scripts/run-rest-control.sh
```

Host PHP:

```bash
export PATH="$HOME/.local/bin:$PATH"
export HYPERTUBE_PHP_RUNTIME_PATH=/opt/php/8.5/lib/libphp.so  # ZTS embed; GMA needs PHP 8.4+
(cd catalog-quote-receiver && composer install --no-dev)
./scripts/run-gg-catalog.sh
```

Install the Maven Graft printed by `gg` / Vision into `fixtures/java-catalog-caller`.
