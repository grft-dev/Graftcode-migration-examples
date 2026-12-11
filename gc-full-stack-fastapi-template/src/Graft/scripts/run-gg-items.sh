#!/usr/bin/env bash
# Host ItemReceiver (Python) under Graftcode Gateway (gg).
# Optional: GRAFTCODE_PROJECT_KEY / GC_PROJECT_KEY for stable project feed.
set -euo pipefail
export PATH="${HOME}/.local/bin:${HOME}/.grft/bin:${PATH}"

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
MODULE="${ROOT}/ItemReceiver"
PROJECT_KEY="${GRAFTCODE_PROJECT_KEY:-${GC_PROJECT_KEY:-}}"

if [[ ! -f "$MODULE/pyproject.toml" ]]; then
  echo "Missing $MODULE/pyproject.toml" >&2
  exit 1
fi

ARGS=(
  --modules "$MODULE"
  --runtime python
  --port "${GG_PORT:-9080}"
  --httpPort "${GG_HTTP_PORT:-9081}"
  --types item_receiver.ItemReceiver
  --methods ping,list_items_json,get_item_json,create_item,update_item,delete_item,count_items,reset_store
  --verbosity "${GG_VERBOSITY:-info}"
)

if [[ -n "$PROJECT_KEY" ]]; then
  ARGS+=(--projectKey "$PROJECT_KEY")
  echo "Using Project Key from env (value not printed)."
else
  echo "No Project Key set — free/local registry id may churn on Gateway restart."
fi

echo "Hosting ItemReceiver (Python) via gg on :${GG_PORT:-9080} (Vision /GV)"
exec gg "${ARGS[@]}"
