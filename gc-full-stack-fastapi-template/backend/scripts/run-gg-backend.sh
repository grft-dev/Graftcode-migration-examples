#!/usr/bin/env bash
# Host the migrated backend (backend/graft_api.py) in Graftcode Gateway - Linux/macOS/Docker.
set -euo pipefail
cd "$(dirname "$0")/.."
GG_BIN="${GG_BIN:-gg}"
# DTO dataclasses must be listed in --types too, otherwise the IDL references
# undefined types and grft.dev package generation fails (HTTP 500).
# Troubleshooting: a stale user-site hypertube-python-sdk (< 3.2.4) shadows gg's bundled runtime and drops request
# headers for graftcode-context 1.1.0 -> upgrade it (pip install --user -U hypertube-python-sdk).
TYPES="graft_api.LoginService,graft_api.UsersService,graft_api.ItemsService,graft_api.UtilsService,graft_api.Token,graft_api.Message,graft_api.UserPublic,graft_api.UsersPublic,graft_api.ItemPublic,graft_api.ItemsPublic"
if [[ "${FASTAPI_ENV:-}" == "development" ]]; then TYPES="${TYPES},graft_api.PrivateService"; fi
ARGS=(--modules "$(pwd)" --runtime python --port "${GG_PORT:-9180}" --httpPort "${GG_HTTP_PORT:-9181}"
      --types "$TYPES" --corsAllowedOrigins "${FRONTEND_HOST:-http://localhost:5173}"
      --verbosity "${GG_VERBOSITY:-info}")
PROJECT_KEY="${GRAFTCODE_PROJECT_KEY:-${GC_PROJECT_KEY:-}}"
if [[ -n "$PROJECT_KEY" ]]; then ARGS+=(--projectKey "$PROJECT_KEY"); echo "Using Project Key from env (value not printed)."; fi
echo "Hosting graft_api ($TYPES) on ws://0.0.0.0:${GG_PORT:-9180}/ws"
exec "$GG_BIN" "${ARGS[@]}"
