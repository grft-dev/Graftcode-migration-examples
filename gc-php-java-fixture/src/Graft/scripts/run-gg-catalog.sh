#!/usr/bin/env bash
# Host PHP CatalogQuoteReceiver under Graftcode Gateway (gg 1.5.x) for Day-14 PHP→Java.
set -euo pipefail
export PATH="${HOME}/.local/bin:${HOME}/.grft/bin:${PATH}"

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
RECV="${ROOT}/catalog-quote-receiver"
PROJECT_KEY="${GRAFTCODE_PROJECT_KEY:-${GC_PROJECT_KEY:-}}"

if [[ -z "${HYPERTUBE_PHP_RUNTIME_PATH:-}" ]]; then
  for candidate in \
    /opt/php/8.5/lib/libphp.so \
    /opt/php/8.4/lib/libphp.so \
    /opt/php/8.3/lib/libphp.so \
    /usr/local/lib/libphp.so; do
    if [[ -f "$candidate" ]]; then
      export HYPERTUBE_PHP_RUNTIME_PATH="$candidate"
      break
    fi
  done
fi
if [[ -z "${HYPERTUBE_PHP_RUNTIME_PATH:-}" ]]; then
  echo "Missing ZTS libphp.so — set HYPERTUBE_PHP_RUNTIME_PATH (see README)." >&2
  exit 1
fi
echo "HYPERTUBE_PHP_RUNTIME_PATH=${HYPERTUBE_PHP_RUNTIME_PATH}"

if [[ ! -f "${RECV}/vendor/autoload.php" ]]; then
  echo "Missing Composer autoload — run: (cd ${RECV} && composer install)" >&2
  exit 1
fi

ARGS=(
  --runtime php
  --modules "${RECV}"
  --port "${GG_PORT:-9080}"
  --httpPort "${GG_HTTP_PORT:-9081}"
  --types 'Catalog\CatalogQuoteReceiver,Catalog\Quote'
  --methods ping,getPriceCents,itemExists,getQuote,listSkusCsv,getWideCatalogIdString,quoteOrError
)

if [[ -n "$PROJECT_KEY" ]]; then
  ARGS+=(--projectKey "$PROJECT_KEY")
  echo "Using Project Key from env (value not printed)."
else
  echo "No Project Key set — free/local registry id may churn on Gateway restart."
fi

echo "Hosting CatalogQuoteReceiver (PHP) on :${GG_PORT:-9080} / http :${GG_HTTP_PORT:-9081}"
exec gg "${ARGS[@]}"
