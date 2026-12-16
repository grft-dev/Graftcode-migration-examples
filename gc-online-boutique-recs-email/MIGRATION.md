# Migration notes — QUARANTINED (not an in-place conversion)

> **Status (2026-12-16):** Boss quality reset. This folder is **not** a completed true in-place Graftcode migration. Day-9 shipped an **additive** `src/Graft/` path + fixture callers + in-memory catalog + `*Json` APIs, and invented a Python “email → recommendations” edge that **does not exist** upstream. Rebuild aborted: recommendationservice depends on Go productcatalog over gRPC; real callers of both services are Go; emailservice is dummy-only and does not call recommendations. Gap filed for Michał.

## What exists today (honest)

- **Additive Receiver:** `src/Graft/RecommendationReceiver/` + `_catalog_store.py` (fixed in-process SKUs — **not** upstream productcatalog / `products.json` over gRPC).
- **Fixture callers / control:** `src/Graft/fixtures/python-email-caller/`, `rest-recs-control/` — **not** converted Go frontend/checkout call sites; **not** an upstream email→recs edge.
- **Thin upstream pointer:** `upstream/README.md` only — full `src/recommendationservice` / `src/emailservice` trees were never vendored.
- **MIGRATION.md (Day-9)** stated glue is **additive** / no LOC-cut claim — correct for what shipped; incorrect if labeled “migration” under boss bars.

## Why rebuild stopped

Boss principles (no architecture change; replace gRPC in original packages; real callers/tests; **net LOC negative**; prefer upstream persistence; DTOs not `*Json`; no invented fixtures) cannot be met here without product guidance:

1. **Fictional pair** — upstream recommendationservice and emailservice never call each other; Day-9 sold Python→Python between them.
2. **Peer catalog is Go gRPC** — `ListRecommendations` requires `product_catalog_stub.ListProducts`. Keeping residual gRPC fails conversion purity; loading local JSON/IDs invents persistence (Day-9 redux).
3. **Real S2S callers are Go** (`frontend`, `checkoutservice`) — same Michał gap as cart/currency, but recs is not self-contained without the Go catalog peer.
4. **Emailservice** is `DummyEmailService` only; no real persistence; converting it does not salvage the pair.
5. **Zero upstream tests** for either service; inventing an email→recs suite recreates forbidden fixtures.

## Out of scope until Michał decides

- Claiming “in-place migration” or “Boutique recommendations/email converted in original packages.”
- Marketing Day-9 SPEED (~1.44× REST at c=1) as a migration proof.
- Pretending fixture callers are Go frontend/checkout product paths.
- Relabeling the additive pack as fixture **and** still listing it under `vs-grpc` / `python-python` migration claims without quarantine.

## Day-9 technical residue (do not oversell)

| Area | Path |
|---|---|
| Receiver + catalog store | `src/Graft/RecommendationReceiver/` |
| Fixture callers / REST control | `src/Graft/fixtures/` |
| Speed (additive microbench) | `benchmarks/SPEED.md` |

## Secrets

Never commit `GRAFTCODE_PROJECT_KEY` / `HYPERTUBE_KEY` / `hypertube.lic`.
