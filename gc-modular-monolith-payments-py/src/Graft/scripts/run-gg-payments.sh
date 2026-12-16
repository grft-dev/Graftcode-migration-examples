#!/usr/bin/env bash
# Host PaymentsReceiver (.NET) under Graftcode Gateway for Day-7 .NET → Python.
# Optional: GRAFTCODE_PROJECT_KEY / GC_PROJECT_KEY for stable project feed.
set -euo pipefail
export PATH="${DOTNET_ROOT:-$HOME/.dotnet}:$HOME/.local/bin:$HOME/.grft/bin:${PATH}"
export DOTNET_ROOT="${DOTNET_ROOT:-$HOME/.dotnet}"

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
PUB="${ROOT}/PaymentsReceiver/publish"
DLL="${PUB}/MyMeetings.Graft.PaymentsReceiver.dll"

PROJECT_KEY="${GRAFTCODE_PROJECT_KEY:-${GC_PROJECT_KEY:-}}"

if [[ ! -f "$DLL" ]]; then
  echo "Missing $DLL — run: dotnet publish -c Release -o $PUB $ROOT/PaymentsReceiver" >&2
  exit 1
fi

ARGS=(
  "$DLL"
  --runtime netcore
  --port "${GG_PORT:-9080}"
  --httpPort "${GG_HTTP_PORT:-9081}"
  --types MyMeetings.Graft.PaymentsReceiver.PaymentsReceiverFacade
  --methods Ping,ResetStore,BuySubscription,PrepareMeetingFeePayment,MarkMeetingFeePaymentAsPaid,GetSubscriptionJson,GetMeetingFeeJson,CountSubscriptions,CountMeetingFees
  --verbosity "${GG_VERBOSITY:-info}"
)

if [[ -n "$PROJECT_KEY" ]]; then
  ARGS+=(--projectKey "$PROJECT_KEY")
  echo "Using Project Key from env (value not printed)."
else
  echo "No Project Key set — free/local registry id may churn on Gateway restart."
fi

echo "Hosting PaymentsReceiver (.NET) via gg on :${GG_PORT:-9080}"
exec gg "${ARGS[@]}"
