#!/usr/bin/env bash
# Host converted customers + visits Receivers under Graftcode Gateway.
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
export JAVA_HOME="${JAVA_HOME:-/usr/lib/jvm/java-21-openjdk-amd64}"
export PATH="${HOME}/.local/bin:${PATH}"

CUST="${ROOT}/spring-petclinic-customers-service/target/customers-receiver-1.0.0-graft.jar"
VIS="${ROOT}/spring-petclinic-visits-service/target/visits-receiver-1.0.0-graft.jar"

if [[ ! -f "$CUST" || ! -f "$VIS" ]]; then
  echo "Missing graft jars — run: mvn -pl spring-petclinic-customers-service,spring-petclinic-visits-service -am package" >&2
  exit 1
fi

if [[ -z "${GRAFTCODE_PROJECT_KEY:-}" ]]; then
  echo "Set GRAFTCODE_PROJECT_KEY (never commit it)." >&2
  exit 1
fi

exec gg --runtime java \
  --modules "${CUST},${VIS}" \
  --types 'org.springframework.samples.petclinic.customers.Customers,org.springframework.samples.petclinic.visits.Visits' \
  --projectKey "${GRAFTCODE_PROJECT_KEY}" \
  --endpoint "${GRAFTCODE_ENDPOINT:-https://grft.dev}" \
  --port "${GG_PORT:-9080}" \
  --httpPort "${GG_HTTP_PORT:-9081}"
