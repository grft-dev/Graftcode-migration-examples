# Migration notes — QUARANTINED (not an in-place conversion)

> **Status (2026-12-16):** Boss quality reset. This folder is **not** a completed true in-place Graftcode migration. Day-7 shipped an **additive** thin `src/Graft/` fixture (in-memory store, `*Json` string APIs, invented Python + REST-control callers). Rebuild aborted: there is **no real upstream tree to convert in place** here, and forking the SQL MyMeetings Payments module hits the same **`IEventsBus`** wall already documented for sibling [`gc-modular-monolith-with-ddd`](../gc-modular-monolith-with-ddd/) (PR #15). **Do not invent around that gap.** Gap filed for Michał.

## What exists today (honest)

- **Additive Receiver:** `src/Graft/PaymentsReceiver/` — Payments-shaped ops (`BuySubscription`, `PrepareMeetingFeePayment`, `MarkMeetingFeePaymentAsPaid`) backed by in-process `PaymentStore` (**not** SQL / Autofac / `PaymentsStartup`).
- **`*Json` string surface:** `GetSubscriptionJson` / `GetMeetingFeeJson` — not typed DTOs.
- **Fixture callers / control:** `src/Graft/fixtures/python-payments-caller/`, `src/Graft/fixtures/rest-payments-control/` — **not** converted production call sites from any upstream app.
- **Thin upstream pin:** `upstream/` + `UPSTREAM.md` name inspiration only — **not** a vendored MyMeetings Payments module.

## Why rebuild stopped

Boss principles (no architecture change; replace gRPC/REST / queues→Graft plugin; real boundary only; **net LOC negative**; convert existing tests; prefer real persistence; DTOs not `*Json`; no invented fixtures) cannot be met here without product guidance:

1. This pack was **never** an in-place conversion — it is a surgical polyglot fixture beside a missing product tree.
2. True in-place against [kgrzybek/modular-monolith-with-ddd](https://github.com/kgrzybek/modular-monolith-with-ddd) Payments reuses the sibling gap: Meetings/Registrations → Payments is **`IEventsBus`**, not REST/gRPC; API → Payments is in-proc `IPaymentsModule` behind public browser REST.
3. Sibling rebuild already aborted (PR #15). **Inventing** a Python caller + thin façade around that gap would recreate Day-7 additive quality under a new label.

## Out of scope until Michał decides

- Claiming “in-place migration” or “.NET → Python Payments converted.”
- Marketing Day-7 SPEED (~1.75× c=1) as a migration proof.
- Pretending fixture Python callers are MyMeetings / eShop product paths.
- Bypassing `IEventsBus` with a parallel invented service.

## Day-7 technical residue (do not oversell)

| Area | Path |
|---|---|
| Receiver + in-memory store | `src/Graft/PaymentsReceiver/` |
| Fixture Python callers | `src/Graft/fixtures/python-payments-caller/` |
| REST control (additive) | `src/Graft/fixtures/rest-payments-control/` |
| Speed (additive microbench) | `benchmarks/SPEED.md` |
| Glue include list | `src/Graft/glue-include-list.txt` (~1058 LOC additive) |

## Secrets

Never commit `GRAFTCODE_PROJECT_KEY` / `HYPERTUBE_KEY` / `hypertube.lic`.
