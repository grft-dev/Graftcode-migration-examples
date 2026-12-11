#!/usr/bin/env bash
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
JAR="${ROOT}/fixtures/rest-control/target/rest-control-1.0.0.jar"
if [[ ! -f "$JAR" ]]; then
  echo "Missing $JAR — build rest-control first" >&2
  exit 1
fi
export REST_PORT="${REST_PORT:-7070}"
exec java -jar "$JAR"
