#!/usr/bin/env bash
# Host RecommendationReceiver (Python) under Graftcode Gateway (gg).
# Optional: GRAFTCODE_PROJECT_KEY / GC_PROJECT_KEY for stable project feed.
set -euo pipefail
export PATH="${HOME}/.local/bin:${HOME}/.grft/bin:${PATH}"

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
MODULE="${ROOT}/RecommendationReceiver"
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
  --types recommendation_receiver.RecommendationReceiver
  --methods ping,catalog_count,catalog_json,list_recommendations_json,set_seed,reset_catalog
  --verbosity "${GG_VERBOSITY:-info}"
)

if [[ -n "$PROJECT_KEY" ]]; then
  ARGS+=(--projectKey "$PROJECT_KEY")
  echo "Using Project Key from env (value not printed)."
else
  echo "No Project Key set — free/local registry id may churn on Gateway restart."
fi

echo "Hosting RecommendationReceiver (Python) via gg on :${GG_PORT:-9080} (Vision /GV)"
exec gg "${ARGS[@]}"
