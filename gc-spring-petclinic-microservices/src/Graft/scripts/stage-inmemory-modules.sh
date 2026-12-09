#!/usr/bin/env bash
# Explode Receiver JARs into the layout GraftConfig expects for Java 21+ inmemory.
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
CALLER="$ROOT/fixtures/java-aggregator-caller"
CUST_JAR="$ROOT/customers-receiver/target/customers-receiver-1.0.0.jar"
VIS_JAR="$ROOT/visits-receiver/target/visits-receiver-1.0.0.jar"
BASE="$CALLER/resources/maven/org.springframework.samples.petclinic.graft"

if [[ ! -f "$CUST_JAR" || ! -f "$VIS_JAR" ]]; then
  echo "Build receivers first" >&2
  exit 1
fi

rm -rf "$BASE/customers-receiver" "$BASE/visits-receiver"
mkdir -p "$BASE/customers-receiver" "$BASE/visits-receiver"
( cd "$BASE/customers-receiver" && jar xf "$CUST_JAR" )
( cd "$BASE/visits-receiver" && jar xf "$VIS_JAR" )
echo "Staged inmemory modules under $BASE"
echo "Add to -cp: $BASE/customers-receiver:$BASE/visits-receiver:$CUST_JAR:$VIS_JAR"
