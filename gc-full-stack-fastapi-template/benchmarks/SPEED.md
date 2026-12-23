# Speed / honesty — in-place FastAPI items

**Date:** 2026-12-16 Europe/Warsaw  
**Machine:** see `results/2026-12-16-inplace/machine.txt`  
**Op:** list items (Graft `Items.read_items` vs ephemeral upstream `GET /api/v1/items/`) on the **same Postgres**.

| Lane | c | p50 ms | p95 ms |
|---|---:|---:|---:|
| Graft remote (WS) | 1 | **1.792** | 2.428 |
| Ephemeral upstream REST | 1 | **7.222** | 8.111 |
| Graft remote (WS) | 4 | **7.886** | 9.093 |
| Ephemeral upstream REST | 4 | **13.145** | 36.508 |

Approx ratios (Graft faster): c=1 ~**4.0×**; c=4 ~**1.7×**.

## Method notes

- Graft lane: Gateway `gg` 1.5.2 hosting converted `Items` + Postgres; pip Graft Caller `GraftConfig.host=ws://127.0.0.1:9080/ws`.
- REST lane: **ephemeral** upstream pin FastAPI (not in this tree) + JWT Bearer; same DB. Not a committed dual path.
- Auth asymmetry disclosed: Graft uses explicit `owner_id`/`is_superuser`; REST uses OAuth2 token.
- Transport asymmetry disclosed: WebSocket vs HTTP/JSON.
- Raw JSON: `results/2026-12-16-inplace/`.

## Do not claim

- Universal Graft > FastAPI/OpenAPI in production.
- Fairness without reading method notes (auth + transport differ).
- That the React OpenAPI client was converted (it was not — Michał gap).
