# Migration notes — QUARANTINED (not an in-place conversion)

> **Status (2026-12-16):** Boss quality reset. This folder is **not** a completed true in-place Graftcode migration. Day-1 shipped an **additive** `src/Graft/` path + fixture caller. Rebuild aborted: the real cross-module boundary is `IEventsBus`, not REST/gRPC. See gap note for Michał in the Project store.

## What exists today (honest)

- **Additive Receiver:** `src/Graft/PaymentsReceiver/` boots real `PaymentsStartup` + SQL (good persistence; not sufficient alone).
- **Fixture caller:** `src/Graft/fixtures/payments-caller/` — **not** a converted production call site.
- **Unchanged production path:** API Payments controllers still call in-proc `IPaymentsModule`.
- **Unchanged module messaging:** Meetings/Registrations ↔ Payments stays on `IEventsBus` (integration events).

## Why rebuild stopped

Boss principles (no architecture change; replace gRPC/REST / queues→Graft plugin; real boundary only; **net LOC negative**; convert existing tests; no invented fixtures) cannot be met here without product guidance:

1. Cross-module edge is **async `IEventsBus`**, not sync REST/gRPC.
2. Sync edge is **in-proc `IPaymentsModule`** behind public browser REST (REST should stay for anonymous/HTTP clients).
3. Adding Graft beside retained REST + Receiver host is **positive** LOC (Day-1 include list already showed Graft glue ≥ REST week-1 glue).

## Out of scope until Michał decides

- Claiming “in-place migration” or “module call sites converted.”
- Marketing LOC reduction or topology ease beyond Day-1 fixture smoke.
- Pretending `IEventsBus` handlers are Graft methods.

## Day-1 technical residue (do not oversell)

| Area | Path |
|---|---|
| Receiver + host | `src/Graft/PaymentsReceiver/` |
| Fixture caller | `src/Graft/fixtures/payments-caller/` |
| Bench harness | `src/Graft/benchmarks/PaymentsBench/` |
| Speed (honest: no Graft win) | `benchmarks/SPEED.md` |

## Secrets

- Never commit `GRAFTCODE_PROJECT_KEY` / SQL passwords.
