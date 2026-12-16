#!/usr/bin/env bash
# Host OrderPricingReceiver (Ruby gem) under Graftcode Gateway (gg).
# Gem name: order-pricing · require: order_pricing (hyphen ≠ underscore).
set -euo pipefail
export PATH="${HOME}/.local/bin:${HOME}/.grft/bin:${HOME}/.dotnet:${PATH}"

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
MODULE="${ROOT}/OrderPricingReceiver"
PROJECT_KEY="${GRAFTCODE_PROJECT_KEY:-${GC_PROJECT_KEY:-}}"

# Hypertube needs MRI shared library for Ruby Receivers (docs Docker path).
export HYPERTUBE_RUBY_RUNTIME_PATH="${HYPERTUBE_RUBY_RUNTIME_PATH:-/usr/lib/x86_64-linux-gnu/libruby-3.2.so}"

if [[ ! -f "$MODULE/order-pricing.gemspec" ]]; then
  echo "Missing $MODULE/order-pricing.gemspec" >&2
  exit 1
fi

(
  cd "$MODULE"
  bundle install --quiet
)

ARGS=(
  "$MODULE"
  --runtime ruby
  --port "${GG_PORT:-9080}"
  --httpPort "${GG_HTTP_PORT:-9081}"
  --types OrderPricingReceiver
  --methods ping,has_sku,unit_price_cents,catalog_json,quote_json,quote_total_cents,require_name_hint
)

if [[ -n "$PROJECT_KEY" ]]; then
  ARGS+=(--projectKey "$PROJECT_KEY")
  echo "Using Project Key from env (value not printed)."
else
  echo "No Project Key set — free/local registry id may churn on Gateway restart."
fi

echo "Hosting order-pricing (Ruby) via gg on :${GG_PORT:-9080} (Vision /GV)"
echo "HYPERTUBE_RUBY_RUNTIME_PATH=${HYPERTUBE_RUBY_RUNTIME_PATH}"
exec gg "${ARGS[@]}"
