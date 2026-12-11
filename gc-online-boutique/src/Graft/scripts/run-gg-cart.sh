#!/usr/bin/env bash
# Host CartReceiver under Graftcode Gateway (gg 1.5.x).
# Optional: GRAFTCODE_PROJECT_KEY / GC_PROJECT_KEY for stable project feed.
# Redis: set REDIS_ADDR (e.g. 127.0.0.1:6379). Unset → in-process memory cache.
set -euo pipefail
export PATH="${DOTNET_ROOT:-$HOME/.dotnet}:$HOME/.local/bin:$PATH"
export DOTNET_ROOT="${DOTNET_ROOT:-$HOME/.dotnet}"

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
PUB="${ROOT}/CartReceiver/publish"
DLL="${PUB}/OnlineBoutique.Graft.CartReceiver.dll"

PROJECT_KEY="${GRAFTCODE_PROJECT_KEY:-${GC_PROJECT_KEY:-}}"

if [[ ! -f "$DLL" ]]; then
  echo "Missing $DLL — run: dotnet publish -c Release -o $PUB $ROOT/CartReceiver" >&2
  exit 1
fi

ARGS=(
  "$DLL"
  --port "${GG_PORT:-9080}"
  --httpPort "${GG_HTTP_PORT:-9081}"
  --types OnlineBoutique.Graft.CartReceiver.CartReceiverFacade
  --methods AddItem,EmptyCart,GetCartJson,GetItemCount,Ping
)

if [[ -n "$PROJECT_KEY" ]]; then
  ARGS+=(--projectKey "$PROJECT_KEY")
  echo "Using Project Key from env (value not printed)."
else
  echo "No Project Key set — free/local registry id may churn on Gateway restart."
fi

if [[ -n "${REDIS_ADDR:-}" ]]; then
  echo "REDIS_ADDR=$REDIS_ADDR"
else
  echo "REDIS_ADDR unset — CartStoreHost will use DistributedMemoryCache."
fi

exec gg "${ARGS[@]}"
