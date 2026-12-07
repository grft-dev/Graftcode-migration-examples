# Migration notes — Day-1 Payments

## In scope

- **Boundary:** Payments module week-1 unary ops: `BuySubscription`, `MarkMeetingFeePaymentAsPaid` (plus harness `PrepareMeetingFeePayment`).
- **Receiver:** `src/Graft/PaymentsReceiver/PaymentsReceiverFacade` boots real `PaymentsStartup` (Autofac, SQL, Quartz, SqlStreamStore).
- **Caller:** NuGet Graft from the stable project registry; topology via `GraftConfig` (`inmemory` ↔ `ws://…/ws`).
- **Public HTTP:** Payments REST controllers **retained** (browser / anonymous path).
- **Domain LOC changed:** 0 (money mapping uses `double` on the Graft surface only).

## Out of scope (Day-1)

- Dual-path inside ASP.NET controllers (still additive Graft path).
- `IEventsBus` Meetings↔Payments events.
- Other modules (Meetings, Registrations, Administration, UserAccess) as Graft surfaces.
- gRPC / tRPC comparison lanes.
- Claiming glue LOC reduction or speed wins.

## What changed (Graftcode)

| Area | Path |
|---|---|
| Receiver + host | `src/Graft/PaymentsReceiver/` |
| Caller fixture | `src/Graft/fixtures/payments-caller/` |
| Bench harness | `src/Graft/benchmarks/PaymentsBench/` |
| Glue include list | `src/Graft/glue-include-list.txt` |
| Speed results | `benchmarks/SPEED.md` + `src/Graft/benchmarks/results/` |

## Secrets

- Never commit `GRAFTCODE_PROJECT_KEY` / `GC_PROJECT_KEY` or SQL passwords.
- Set `GRAFT_PAYMENTS_CONNECTION_STRING` and the Project Key in the environment.
- Registry URL may be public; the Project Key is for Gateway publication identity only.
