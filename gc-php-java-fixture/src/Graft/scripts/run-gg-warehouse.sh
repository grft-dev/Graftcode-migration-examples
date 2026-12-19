#!/usr/bin/env bash
# Host Java WarehouseHintReceiver for the Day-14 reverse smoke (Java → PHP).
set -euo pipefail
export PATH="${HOME}/.local/bin:${HOME}/.grft/bin:${PATH}"
export JAVA_HOME="${JAVA_HOME:-/usr/lib/jvm/java-21-openjdk-amd64}"

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
RECV="${ROOT}/warehouse-hint-receiver"
PROJECT_KEY="${GRAFTCODE_PROJECT_KEY:-${GC_PROJECT_KEY:-}}"
JAR="${RECV}/target/warehouse-hint-receiver-1.0.0.jar"

if [[ ! -f "$JAR" ]]; then
  (cd "$RECV" && mvn -q -DskipTests package)
fi

ARGS=(
  "$JAR"
  --runtime java
  --port "${GG_PORT:-9180}"
  --httpPort "${GG_HTTP_PORT:-9181}"
  --types warehouse.WarehouseHintReceiver
  --methods ping,binCount,hintForSku
)

if [[ -n "$PROJECT_KEY" ]]; then
  ARGS+=(--projectKey "$PROJECT_KEY")
  echo "Using Project Key from env (value not printed)."
fi

echo "Hosting WarehouseHintReceiver (Java) on :${GG_PORT:-9180}"
exec gg "${ARGS[@]}"
