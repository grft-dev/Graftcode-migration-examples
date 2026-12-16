#!/usr/bin/env bash
# Host ItemReceiver (Python) under Graftcode Gateway (gg).
# Optional: GRAFTCODE_PROJECT_KEY / GC_PROJECT_KEY for stable project feed.
#
# MCP: public @staticmethod methods are exposed at http://127.0.0.1:${GG_HTTP_PORT:-9081}/mcp
# (also on --port). Cursor client: ../../.cursor/mcp.json (url-only).
# --mcpBaseClass not required when --types/--methods already pin ItemReceiver
# (tools/list uses bare snake_case method names). Add
#   --mcpBaseClass item_receiver.ItemReceiver
# only if tools/call fails to resolve without params.class.
set -euo pipefail
export PATH="${HOME}/.local/bin:${HOME}/.grft/bin:/usr/bin:${PATH}"

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
MODULE="${ROOT}/ItemReceiver"
PROJECT_KEY="${GRAFTCODE_PROJECT_KEY:-${GC_PROJECT_KEY:-}}"
GG_PORT="${GG_PORT:-9080}"
GG_HTTP_PORT="${GG_HTTP_PORT:-9081}"

if [[ ! -f "$MODULE/pyproject.toml" ]]; then
  echo "Missing $MODULE/pyproject.toml" >&2
  exit 1
fi

ARGS=(
  --modules "$MODULE"
  --runtime python
  --port "$GG_PORT"
  --httpPort "$GG_HTTP_PORT"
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

echo "Hosting ItemReceiver (Python) via gg on :${GG_PORT} (Vision /GV)"
echo "MCP endpoint: http://127.0.0.1:${GG_HTTP_PORT}/mcp  (smoke: node scripts/mcp-smoke.mjs)"
exec gg "${ARGS[@]}"
