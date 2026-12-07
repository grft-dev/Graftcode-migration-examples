# Payments Day-1 runtime harness

Console driver: `PaymentsBench/` — lanes `direct`, `graft-inmemory`, `graft-remote`.

Latest archived results: `results/2026-12-05-payments-day1/`  
Store mirror + write-up: see Project store `docs/migrations/gc-modular-monolith-with-ddd-speed.md`.

Stop Gateway before `direct` / `graft-inmemory` (shared SQL outbox). Start Gateway before `graft-remote`.
