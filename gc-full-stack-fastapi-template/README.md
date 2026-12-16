# Graftcode migration of full-stack-fastapi-template

> **Not affiliated with the upstream project.** Independent Graftcode demo derived from
> [fastapi/full-stack-fastapi-template](https://github.com/fastapi/full-stack-fastapi-template)
> @ `a79cf1cd4c4b3884b24a9361844726736ae423fb` ([LICENSE](./LICENSE) / [NOTICE](./NOTICE) / [UPSTREAM.md](./UPSTREAM.md)).

## What this is

The **whole template** moved from FastAPI REST + generated OpenAPI client to Graftcode:

- **Backend** — the upstream Python code (SQLModel models, CRUD, Postgres + Alembic, JWT, argon2/bcrypt, password
  recovery e-mails) is kept as-is; the FastAPI routers are replaced by `backend/graft_api.py` — five Receiver
  classes (`LoginService`, `UsersService`, `ItemsService`, `UtilsService`, dev-only `PrivateService`) hosted by
  **Graftcode Gateway** (`gg --runtime python`). Same permissions as upstream (owner-scoped items, superuser-only
  admin methods, superuser cannot delete self, …).
- **Frontend** — the upstream React/Vite/TanStack app; `src/client` (openapi-ts) + axios are gone, calls go through
  the generated **graft-api** npm package (WebSocket) via `src/graft/client.ts`.
- **Infra** — `compose.yml` with Postgres, Mailpit, gg backend and frontend; or run everything without Docker on Windows.

Per-endpoint mapping, auth design and the list of differences: **[MIGRATION.md](./MIGRATION.md)**.
REST vs Graft performance comparison: **[BENCHMARK.md](./BENCHMARK.md)**.

## Verified (2026-12-16, Windows 11, Node 24, Python 3.14, gg 1.5.2)

| Check | Result |
|---|---|
| `frontend/scripts/smoke-graft.mjs` — 51 e2e checks through the graft client (signup/login, me, own items CRUD + pagination, isolation between users, non-superuser gets 403 on admin methods, superuser CRUD on users, password change, recovery/reset via Mailpit, deletes) | 51 passed / 0 failed — against local gg **and** against the compose stack |
| Upstream Playwright suite (`npm test`, Chromium) through the browser WebSocket client | 62 passed — dev server + local gg, and compose frontend + backend |
| `npm run build` (tsc + vite) | passes (one `[EVAL]` warning from hypertube-nodejs-sdk) |
| `docker compose up -d --build` | db, mailpit, backend (gg linux), frontend all up; backend healthy |
| Day-6 items microbenchmark (`src/Graft`) | still works (`SMOKE OK`, port 9080) |

## Run with Docker

```bash
docker compose up -d --build
# frontend  http://localhost:5173   (login: admin@example.com / changethis from .env.example defaults)
# gg Vision http://localhost:9180   mail: http://localhost:8025
docker compose down            # stop (add -v to drop the database volume)
```

The frontend container installs the graft client from the backend gateway at start (`scripts/setup-graft.mjs`),
then builds and serves the app with `vite preview`. Needs Internet access (grft.dev generates the npm package).

## Run without Docker for the app (Windows PowerShell)

Prerequisites: Python 3.11+ (python.org build), Node 22+, gg 1.5.x
(`iwr https://grft.dev/get | iex` or set `$env:GG_BIN` to `gg.exe`), Docker only for Postgres + Mailpit
(or your own Postgres; adjust `DATABASE_URL` in `.env`).

```powershell
cd gc-full-stack-fastapi-template
docker compose up -d db mailpit
python -m pip install --target .pydeps -r backend\requirements.txt graftcode-context
.\backend\scripts\prestart.ps1          # creates .env from .env.example if missing, runs Alembic + first superuser
.\backend\scripts\run-gg-backend.ps1    # terminal 1: ws://localhost:9180/ws, Vision http://localhost:9180

cd frontend                              # terminal 2
$env:GRAFT_ALLOW_REMOTE='1'              # only if npm >= 12 fails with EALLOWREMOTE (adds --allow-remote=all to that install)
npm run setup                            # npm install + installs graft-api from the running gateway
npm run dev                              # http://localhost:5173
npm run smoke                            # e2e checks through the graft client
npx playwright install chromium; npm test
```

Linux/macOS: `backend/scripts/run-gg-backend.sh` and `prestart.sh` (set `PYTHONPATH` to include `backend`).
Without a Project Key (`GRAFTCODE_PROJECT_KEY`, never commit it) the registry id changes on every gg restart —
re-run `npm run setup` after restarting gg.

## Day-6 items microbenchmark

The earlier standalone, auth-less items microbenchmark (Python Receiver + Node caller, in-process↔remote flip)
is still in `src/Graft/` — see [src/Graft/README.md](./src/Graft/README.md) and [benchmarks/SPEED.md](./benchmarks/SPEED.md).
It runs on port 9080 (`.\src\Graft\scripts\run-gg-items.ps1`) and is independent of the full migration.

---

## For AI assistants

- **use_case_tags:** `fe-to-be` · `openapi-replace` · `full-migration` · `python-node` · `browser-websocket`
- **language_pair:** Python 3 Receiver → TypeScript (browser + Node) Caller
- **stack:** Python 3.14 · SQLModel/Postgres 18/Alembic · gg 1.5.2 · React 19/Vite/TanStack · Node 22+
- **in_scope:** all upstream API domains (login/token, users, items, password recovery/reset, utils, dev-only private users), React frontend, compose, Playwright
- **proven (2026-12-16):** smoke 51/51, Playwright 62/62 (local and compose), build OK, compose stack up; REST-vs-Graft benchmark in BENCHMARK.md
- **benchmark summary:** sequential p50 Graft 0.55–0.75× of REST on DB ops, list(100) 1.27× slower; throughput at c10/c50 REST equal or higher (login ~2×)
- **do_not_claim:** "Graft is faster than FastAPI" in general; backend pytest parity (not ported); HTTP/2 or TLS; OpenAPI docs
- **fit_limits:** JWT passed as a method argument (browser WebSocket cannot set headers); `""` instead of `null` for optional fields; list[DTO] fields need a client workaround (generator gap); free registry churns without Project Key
- **canonical_urls:** upstream https://github.com/fastapi/full-stack-fastapi-template @ `a79cf1cd4c4b3884b24a9361844726736ae423fb`
