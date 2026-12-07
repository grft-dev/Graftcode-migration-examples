#!/usr/bin/env bash
# Starts Gateway for PaymentsReceiver against the stable project-backed feed.
# Requires GRAFTCODE_PROJECT_KEY or GC_PROJECT_KEY in the environment (never commit the value).
set -euo pipefail
export PATH="${DOTNET_ROOT:-$HOME/.dotnet}:$PATH"
export DOTNET_ROOT="${DOTNET_ROOT:-$HOME/.dotnet}"

ROOT="$(cd "$(dirname "$0")" && pwd)"
PUB="${ROOT}/PaymentsReceiver/publish"
DLL="${PUB}/CompanyName.MyMeetings.Graft.PaymentsReceiver.dll"

: "${GRAFT_PAYMENTS_CONNECTION_STRING:?Set GRAFT_PAYMENTS_CONNECTION_STRING}"

PROJECT_KEY="${GRAFTCODE_PROJECT_KEY:-${GC_PROJECT_KEY:-}}"
if [[ -z "$PROJECT_KEY" ]]; then
  echo "Set GRAFTCODE_PROJECT_KEY or GC_PROJECT_KEY (Portal Project Key). Do not commit it." >&2
  exit 1
fi

if [[ ! -f "$DLL" ]]; then
  echo "Missing $DLL — run: dotnet publish -c Release -o $PUB $ROOT/PaymentsReceiver" >&2
  exit 1
fi

exec gg "$DLL" \
  --port "${GG_PORT:-9080}" \
  --httpPort "${GG_HTTP_PORT:-9081}" \
  --projectKey "$PROJECT_KEY" \
  --types CompanyName.MyMeetings.Graft.PaymentsReceiver.PaymentsReceiverFacade \
  --methods BuySubscription,PrepareMeetingFeePayment,MarkMeetingFeePaymentAsPaid
