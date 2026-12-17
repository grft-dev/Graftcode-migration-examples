# Upstream pin

| Field | Value |
|---|---|
| Upstream | [fastapi/full-stack-fastapi-template](https://github.com/fastapi/full-stack-fastapi-template) |
| Commit | `a79cf1cd4c4b3884b24a9361844726736ae423fb` (see [UPSTREAM.sha](./UPSTREAM.sha)) |
| License | MIT (upstream [LICENSE](./LICENSE) kept, attribution in [NOTICE](./NOTICE)) |
| Scope | **Full migration** of the template: every API domain (login/token, users, items, password recovery/reset, utils, dev-only private users), the React frontend and the compose stack — REST/OpenAPI replaced by Graftcode (see [MIGRATION.md](./MIGRATION.md)). |

This catalog folder is an **independent Graftcode demo**. It is **not affiliated** with FastAPI / Sebastián Ramírez / the upstream maintainers.

## What was taken from upstream

- `backend/app/` — models, CRUD, security, e-mail templates, Alembic migrations, settings: kept (only small adaptations).
  The FastAPI routers (`backend/app/api/routes/*.py`) are replaced by the Graftcode Receivers in `backend/graft_api.py`.
- `frontend/` — the upstream React/Vite/TanStack app; the generated OpenAPI client (`src/client`) and axios are replaced
  by the graft client (`src/graft/client.ts`). Upstream Playwright tests are kept and pass against the graft backend.
- `compose.yml` — reworked (Postgres, Mailpit, gg backend, frontend); Traefik/deployment files are not carried over.

## Where the reference ("before") code lives

- **Full original:** not vendored here. Clone the pinned commit:

  ```bash
  git clone https://github.com/fastapi/full-stack-fastapi-template.git
  git -C full-stack-fastapi-template checkout a79cf1cd4c4b3884b24a9361844726736ae423fb
  ```

  [`scripts/run-side-by-side.ps1`](./scripts/run-side-by-side.ps1) does this automatically (into the git-ignored
  `.upstream/` folder) when `-UpstreamDir` is not given, and runs the original next to the migration — see
  "Run before and after side by side" in [README.md](./README.md).
- [`upstream/items.py`](./upstream/items.py) is only an **excerpt** (`backend/app/api/routes/items.py` at the pin), kept for
  readers and for the Day-6 items microbenchmark in `src/Graft/`.
