#!/usr/bin/env bash
# Host Customers Graft Receiver under Graftcode Gateway (gg 1.5.x) for Day-8 Java→Node.
set -euo pipefail
export PATH="${HOME}/.local/bin:${PATH}"
# Hypertube JVM launcher requires JAVA_HOME (Day-3 lesson).
if [[ -z "${JAVA_HOME:-}" ]]; then
  if [[ -d /usr/lib/jvm/java-21-openjdk-amd64 ]]; then
    export JAVA_HOME=/usr/lib/jvm/java-21-openjdk-amd64
  elif command -v java >/dev/null 2>&1; then
    export JAVA_HOME="$(dirname "$(dirname "$(readlink -f "$(command -v java)")")")"
  fi
fi

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
CUST_JAR="${ROOT}/customers-receiver/target/customers-receiver-1.0.0.jar"
PROJECT_KEY="${GRAFTCODE_PROJECT_KEY:-${GC_PROJECT_KEY:-}}"

if [[ ! -f "$CUST_JAR" ]]; then
  echo "Missing JAR — run: (cd $ROOT/customers-receiver && mvn -q package)" >&2
  exit 1
fi

ARGS=(
  --runtime java
  --modules "${CUST_JAR}"
  --port "${GG_PORT:-9080}"
  --httpPort "${GG_HTTP_PORT:-9081}"
  --types org.springframework.samples.petclinic.graft.customers.CustomersReceiverFacade
  --methods getOwnerJson,petExists,getPetIdsCsv,getPetJson,getDemoEpochMillisString,ping
)

if [[ -n "$PROJECT_KEY" ]]; then
  ARGS+=(--projectKey "$PROJECT_KEY")
  echo "Using Project Key from env (value not printed)."
else
  echo "No Project Key set — free/local registry id may churn on Gateway restart."
fi

echo "Hosting customers Receiver on :${GG_PORT:-9080} / http :${GG_HTTP_PORT:-9081}"
exec gg "${ARGS[@]}"
