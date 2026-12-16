#!/usr/bin/env bash
# Host converted CurrencyService (Node) under Graftcode Gateway (gg).
set -euo pipefail
export PATH="${HOME}/.local/bin:${HOME}/.grft/bin:/usr/bin:${PATH}"

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
MODULE="${ROOT}/package.json"
PROJECT_KEY="${GRAFTCODE_PROJECT_KEY:-${GC_PROJECT_KEY:-}}"

if [[ ! -f "$MODULE" ]]; then
  echo "Missing $MODULE" >&2
  exit 1
fi

ARGS=(
  "$MODULE"
  --runtime nodejs
  --port "${GG_PORT:-9080}"
  --httpPort "${GG_HTTP_PORT:-9081}"
  --types CurrencyService,MoneyDto,SupportedCurrenciesDto
  --methods ping,getSupportedCurrencies,convert
)

if [[ -n "$PROJECT_KEY" ]]; then
  ARGS+=(--projectKey "$PROJECT_KEY")
  echo "Using Project Key from env (value not printed)."
else
  echo "No Project Key set — free/local registry id may churn on Gateway restart."
fi

echo "Hosting CurrencyService via gg on :${GG_PORT:-9080}"
exec gg "${ARGS[@]}"
