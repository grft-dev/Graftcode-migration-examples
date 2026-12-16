# Migration notes — full-stack-fastapi-template items (in-place)

## What was converted (in place)

Pinned upstream tree: `backend/` @ `a79cf1cd4c4b3884b24a9361844726736ae423fb`.

| Before (FastAPI REST) | After (Graft) |
|---|---|
| `APIRouter` handlers in `app/api/routes/items.py` | `Items` public static Receiver methods |
| `ItemPublic` / `ItemsPublic` SQLModel responses | `ItemDto` / `ItemsDto` plain dataclasses |
| `SessionDep` + `CurrentUser` (OAuth2 JWT) | `Session(engine)` + explicit `owner_id` / `is_superuser` |
| `test_items.py` via `TestClient` + JWT headers | Same scenarios calling Graft Receiver surface |
| Items mounted on `api_router` | Items **unmounted** from FastAPI; hosted by `gg` |

**Persistence:** upstream SQLModel `Item` on **Postgres** retained (`DATABASE_URL`).

**Net LOC (items boundary: items.py + item_dto.py + test_items.py + api/main.py + models.py):** upstream **417** → converted **338** (**−79**).

This is an **in-place conversion** of the items boundary — not an additive Graft lane beside untouched FastAPI items routes. Prior `src/Graft/` dict-store / REST-control pack removed.

## Exact files changed

| Path | Change |
|---|---|
| `backend/app/api/routes/items.py` | FastAPI routes → Graft `Items` static methods |
| `backend/app/api/routes/item_dto.py` | **new** portable DTOs |
| `backend/app/api/main.py` | drop `items.router` mount |
| `backend/app/models.py` | remove unused `ItemPublic` / `ItemsPublic` |
| `backend/tests/api/routes/test_items.py` | TestClient/JWT → Graft Receiver calls |
| `backend/scripts/run-gg.sh` | **new** Gateway host |
| Additive `src/Graft/**` + thin `upstream/items.py` + REST-control fixtures | **removed** |

## Auth note

HTTP OAuth2 `CurrentUser` is REST transport glue. Ownership checks are preserved with explicit `owner_id` / `is_superuser` args (same rules as upstream). JWT is not re-implemented on the Graft wire.

## Out of scope / gap for Michał

- **React frontend** `ItemsService` (OpenAPI/HTTP client in the browser) — public browser clients that cannot install a Graft stay on REST per product docs; converting the SPA is a separate FE story. Documented gap — do **not** invent Node fixture callers as the sold migration path.
- Residual FastAPI login/users/utils routes remain for non-items surfaces (not the sold items path).
- Full template rewrite (email, private routes, frontend build).

## Proof

- Tests: `pytest tests/api/routes/test_items.py` under `backend/` with Postgres + `.env`.
- Speed: [benchmarks/SPEED.md](./benchmarks/SPEED.md) — Graft remote `read_items` vs **ephemeral** upstream FastAPI `GET /items/` (not committed); **c=1 and c=4**.

## Secrets

Never commit `GRAFTCODE_PROJECT_KEY` / `HYPERTUBE_KEY` / `hypertube.lic` / `.env`. Portal has no Hypertube key field — docs quick-start sample SDK key for inmemory if needed.

## Gateway ops

- `--types` must include DTO classes: `Items,ItemDto,ItemsDto` (module-qualified).
- Avoid `--methods` filter here — it dropped the type surface in gg 1.5.2 during this rebuild.
- Host needs Python 3.14+ (upstream `requires-python`) and `libpython` on `LD_LIBRARY_PATH` for uv-managed CPython.
