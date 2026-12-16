#!/usr/bin/env bash
# PHP built-in HTTP control over the same CatalogQuoteReceiver façade.
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
RECV="${ROOT}/catalog-quote-receiver"
HOST="${REST_HOST:-127.0.0.1}"
PORT="${REST_PORT:-7070}"

if [[ ! -f "${RECV}/vendor/autoload.php" ]]; then
  echo "Missing Composer autoload — run: (cd ${RECV} && composer install)" >&2
  exit 1
fi

echo "REST control on http://${HOST}:${PORT} (CatalogQuoteReceiver)"
exec php -S "${HOST}:${PORT}" "${ROOT}/fixtures/rest-control/server.php"
