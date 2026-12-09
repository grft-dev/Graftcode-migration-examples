#!/usr/bin/env bash
# Host Customers + Visits Graft Receivers under Graftcode Gateway (gg 1.5.x).
set -euo pipefail
export PATH="${HOME}/.local/bin:${PATH}"

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
CUST_JAR="${ROOT}/customers-receiver/target/customers-receiver-1.0.0.jar"
VIS_JAR="${ROOT}/visits-receiver/target/visits-receiver-1.0.0.jar"
PROJECT_KEY="${GRAFTCODE_PROJECT_KEY:-${GC_PROJECT_KEY:-}}"

if [[ ! -f "$CUST_JAR" || ! -f "$VIS_JAR" ]]; then
  echo "Missing JARs — run: (cd $ROOT/customers-receiver && mvn -q package) && (cd $ROOT/visits-receiver && mvn -q package)" >&2
  exit 1
fi

ARGS=(
  --runtime java
  --modules "${CUST_JAR},${VIS_JAR}"
  --port "${GG_PORT:-9080}"
  --httpPort "${GG_HTTP_PORT:-9081}"
  --types org.springframework.samples.petclinic.graft.customers.CustomersReceiverFacade,org.springframework.samples.petclinic.graft.visits.VisitsReceiverFacade
  --methods getOwnerJson,petExists,getPetIdsCsv,getPetJson,ping,getVisitsJsonForPets,createVisit
)

if [[ -n "$PROJECT_KEY" ]]; then
  ARGS+=(--projectKey "$PROJECT_KEY")
  echo "Using Project Key from env (value not printed)."
else
  echo "No Project Key set — free/local registry id may churn on Gateway restart."
fi

echo "Hosting customers+visits on :${GG_PORT:-9080} / http :${GG_HTTP_PORT:-9081}"
exec gg "${ARGS[@]}"
