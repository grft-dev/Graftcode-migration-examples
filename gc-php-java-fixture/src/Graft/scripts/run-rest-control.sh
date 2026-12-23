#!/usr/bin/env bash
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
RECV="${ROOT}/catalog-quote-receiver"
if [[ ! -f "${RECV}/vendor/autoload.php" ]]; then
  (cd "$RECV" && composer install --no-dev)
fi
echo "REST control on http://127.0.0.1:7070"
exec php -S 127.0.0.1:7070 "${ROOT}/fixtures/rest-control/server.php"
