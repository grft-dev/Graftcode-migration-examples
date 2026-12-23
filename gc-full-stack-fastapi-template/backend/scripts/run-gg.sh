#!/usr/bin/env bash
# Host converted Items Receiver (Python) under Graftcode Gateway (gg).
# Requires: DATABASE_URL / settings env (see ../.env), Postgres up, Python 3.14+.
set -euo pipefail
export PATH="${HOME}/.local/bin:${HOME}/.grft/bin:/usr/bin:${PATH}"

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
SHOWCASE="$(cd "$ROOT/.." && pwd)"
PROJECT_KEY="${GRAFTCODE_PROJECT_KEY:-${GC_PROJECT_KEY:-}}"
GG_PORT="${GG_PORT:-9080}"
GG_HTTP_PORT="${GG_HTTP_PORT:-9081}"

# backend/pyproject is the module root; .env lives one level above backend/
if [[ -f "$SHOWCASE/.env" ]]; then
  set -a
  # shellcheck disable=SC1091
  source "$SHOWCASE/.env"
  set +a
fi

export PYTHONPATH="${ROOT}${PYTHONPATH:+:$PYTHONPATH}"

ARGS=(
  --modules "$ROOT"
  --runtime python
  --port "$GG_PORT"
  --httpPort "$GG_HTTP_PORT"
  --types app.api.routes.items.Items,app.api.routes.item_dto.ItemDto,app.api.routes.item_dto.ItemsDto
  --verbosity "${GG_VERBOSITY:-info}"
)

if [[ -n "$PROJECT_KEY" ]]; then
  ARGS+=(--projectKey "$PROJECT_KEY")
  echo "Using Project Key from env (value not printed)."
else
  echo "No Project Key set — free/local registry id may churn on Gateway restart."
fi

echo "Hosting Items (Python, Postgres) via gg on :${GG_PORT}"
exec gg "${ARGS[@]}"
