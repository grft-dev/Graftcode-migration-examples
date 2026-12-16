#!/usr/bin/env bash
set -euo pipefail
export PATH="${DOTNET_ROOT:-$HOME/.dotnet}:$HOME/.local/bin:$PATH"
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
PUB="$ROOT/src/publish"
DLL="$PUB/OnlineBoutique.Cartservice.dll"
: "${REDIS_ADDR:=127.0.0.1:6379}"
if [[ ! -f "$DLL" ]]; then
  dotnet publish -c Release -o "$PUB" "$ROOT/src/cartservice.csproj"
fi
ARGS=(
  "$DLL"
  --port "${GG_PORT:-9080}"
  --httpPort "${GG_HTTP_PORT:-9081}"
  --types cartservice.services.CartService,cartservice.services.CartDto,cartservice.services.CartItemDto
  --methods AddItem,GetCart,EmptyCart,Ping
)
if [[ -n "${GRAFTCODE_PROJECT_KEY:-${GC_PROJECT_KEY:-}}" ]]; then
  ARGS+=(--projectKey "${GRAFTCODE_PROJECT_KEY:-$GC_PROJECT_KEY}")
fi
exec gg "${ARGS[@]}"
