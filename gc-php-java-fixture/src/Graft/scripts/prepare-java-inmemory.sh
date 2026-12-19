#!/usr/bin/env bash
# Java Hypertube resolves PHP inmemory modules under the Caller resources tree.
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
CALLER="${ROOT}/fixtures/java-catalog-caller"
DEST="${CALLER}/resources/packagist/graftcode-showcase"
mkdir -p "$DEST"
ln -sfn "${ROOT}/catalog-quote-receiver" "${DEST}/catalog-quote-receiver"
echo "Linked ${DEST}/catalog-quote-receiver"
