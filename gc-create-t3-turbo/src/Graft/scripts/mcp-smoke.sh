#!/usr/bin/env bash
# Wrapper for mcp-smoke.mjs — exit non-zero on fail.
set -euo pipefail
ROOT="$(cd "$(dirname "$0")" && pwd)"
exec node "${ROOT}/mcp-smoke.mjs" "$@"
