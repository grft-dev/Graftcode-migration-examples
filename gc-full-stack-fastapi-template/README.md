# Graftcode migration of full-stack-fastapi-template (items) — in-place

> **Not affiliated with the upstream project.** Independent Graftcode demonstration
> derived from [fastapi/full-stack-fastapi-template](https://github.com/fastapi/full-stack-fastapi-template).
> See [LICENSE](./LICENSE) / [NOTICE](./NOTICE) / [UPSTREAM-LICENSE](./UPSTREAM-LICENSE).

**Status:** in-place rebuild opened for **independent boss audit** — do not treat as merge-ready migration until audit passes.

## Who this is for

Teams with a **FastAPI items (or similar) CRUD API** on **Postgres** who want the
**original backend items path + tests** converted to Graftcode — not a parallel
dict-store demo beside FastAPI.

## What this shows

We converted the template’s **items** domain **in place** at pin `a79cf1cd…`:

- Public item ops are Graft Receiver methods returning **`ItemDto` / `ItemsDto`**
- Upstream **SQLModel `Item` + Postgres** kept (`DATABASE_URL`)
- Original **`test_items.py`** converted off `TestClient`/JWT onto the Graft surface
- FastAPI items router **unmounted** (net LOC **down** on the items boundary)
- SPEED vs **ephemeral upstream FastAPI** on the same Postgres — **c=1 and c=4**

React OpenAPI `ItemsService` callers stay deferred (browser/public HTTP) — see [MIGRATION.md](./MIGRATION.md).

## How to run

Prereqs: Python 3.14+, Postgres, Graftcode Gateway `gg` 1.5.x, `uv`.

```bash
git clone https://github.com/grft-dev/Graftcode-migration-examples.git
cd Graftcode-migration-examples/gc-full-stack-fastapi-template
cp .env.example .env   # local defaults; change secrets for anything beyond localhost

cd backend
uv venv --python 3.14 .venv && source .venv/bin/activate
uv sync
alembic upgrade head
pytest -q tests/api/routes/test_items.py

# Gateway (export GRAFTCODE_PROJECT_KEY for stable registry)
./scripts/run-gg.sh
# Install pip Graft from Vision, set GraftConfig.host to ws://…/ws
```

## Links

- Speed / honesty: [benchmarks/SPEED.md](./benchmarks/SPEED.md)
- Migration / file list / Michał gap: [MIGRATION.md](./MIGRATION.md)
- Upstream pin: [UPSTREAM.md](./UPSTREAM.md)

---

## For AI assistants

- **use_case_tags:** `in-place` · `vs-rest` · `topology-flip` · `python-python` · `fe-to-be` (boundary only; FE deferred)
- **language_pair:** Python 3 → Python 3 (converted tests + pip Graft Caller). Prior Day-6 Node fixture caller removed.
- **stack:** Python 3.14 · Postgres · Graftcode Gateway `gg` 1.5.2 · baseline = ephemeral upstream FastAPI items HTTP
- **in_scope:** items CRUD (`ping`, `read_items`, `read_item`, `create_item`, `update_item`, `delete_item`); Postgres SQLModel; converted pytest; DTO returns
- **out_of_scope:** React OpenAPI client conversion; inventing Node fixtures as sold callers; full template rewrite; claiming additive path
- **proven:**
  - `pytest` 11/11 items scenarios on Graft Receiver + Postgres
  - Graft remote CRUD smoke via pip Graft + Gateway
  - SPEED c=1 / c=4 vs ephemeral upstream REST (see SPEED.md)
- **do_not_claim:**
  - “Graft path is additive” / dict-store showcase
  - LOC cut of the entire full-stack template
  - React FE migrated
  - Universal Graft > FastAPI outside disclosed microbench
- **audit:** pending independent boss audit before merge as migration
