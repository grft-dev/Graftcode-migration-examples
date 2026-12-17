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

## Verified (2026-12-16, Windows 11, Node 24, Python 3.14, gg 1.5.5 prerelease, graftcode-context 1.1.0, hypertube 3.2.4)

| Check | Result |
|---|---|
| `frontend/scripts/smoke-graft.mjs` — 54 e2e checks through the graft client (auth via `GraftConfig.setHeaders`; signup/login, me, missing/Basic/bad-token header → 401/403, own items CRUD + pagination, isolation between users, non-superuser gets 403 on admin methods, superuser CRUD on users, password change, recovery/reset via Mailpit, deletes) | 54 passed / 0 failed — against local gg 1.5.5 **and** against the compose stack (gg 1.5.5 Linux) |
| Upstream Playwright suite (`npm test`, Chromium) through the browser WebSocket client | 62 passed — dev server + local gg, and compose frontend + backend |
| `npm run build` (tsc + vite) | passes (one `[EVAL]` warning from hypertube-nodejs-sdk) |
| `docker compose up -d --build` | db, mailpit, backend (gg linux), frontend all up; backend healthy |
| `scripts/run-side-by-side.ps1` (2026-12-17) — upstream REST :8000 + upstream frontend :5173 next to gg :9180 + migrated frontend :5174, one Postgres | health-check OK, REST login `admin@example.com` OK, both frontends 200, smoke 54/54 while running; `-Stop` frees all ports |
| Day-6 items microbenchmark (`src/Graft`) | `SMOKE OK` on gg 1.5.5 (port 9080; re-run `npm run setup` in `fixtures/graft-item-caller` after every gg restart) |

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

Prerequisites: Python 3.11+ (python.org build), Node 22+, **gg 1.5.5** (prerelease:
[v1.5.5 release](https://github.com/grft-dev/graftcode-gateway/releases/tag/v1.5.5) → `gg_windows_amd64.zip`, unpack and set `$env:GG_BIN` to `bin\gg.exe`; the Docker image downloads
`gg_linux_amd64.tar.gz` of the same version), **hypertube-python-sdk ≥ 3.2.4** (see troubleshooting), Docker only for Postgres + Mailpit
(or your own Postgres; adjust `DATABASE_URL` in `.env`).

```powershell
cd gc-full-stack-fastapi-template
docker compose up -d db mailpit
python -m pip install --target .pydeps -r backend\requirements.txt     # includes graftcode-context>=1.1.0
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
### Troubleshooting: every call returns `401: Not authenticated`

The JWT travels as the `Authorization` header (`GraftConfig.setHeaders`) and the backend reads it with graftcode-context 1.1.0.
gg hands the header to its bundled Python runtime (hypertube 3.2.4). An **older `hypertube-python-sdk` in the per-user
site-packages** (e.g. 3.2.1 in `%APPDATA%\Python\Python314\site-packages`) shadows the bundled one and silently drops the headers.
Fix: `python -m pip install --user -U hypertube-python-sdk` (3.2.4 = bundled version). Do **not** set `PYTHONNOUSERSITE=1`
(gg's module analysis then found 0 types on the test machine).

Without a Project Key (`GRAFTCODE_PROJECT_KEY`, never commit it) the registry id changes on every gg restart —
re-run `npm run setup` after restarting gg.

## Run before and after side by side (Windows PowerShell)

`scripts/run-side-by-side.ps1` starts the original REST template and this migration next to each other on **one
shared Postgres** (compose `db` + `mailpit`; both backends get `DATABASE_URL`, `SECRET_KEY`, `FIRST_SUPERUSER*`, SMTP from
this folder's `.env`), so the same data and the same `admin@example.com` / `changethis` account work in both:

```powershell
cd gc-full-stack-fastapi-template
.\scripts\run-side-by-side.ps1 -GgBin C:\path\to\gg-1.5.5\bin\gg.exe [-UpstreamDir C:\path\to\full-stack-fastapi-template]
.\scripts\run-side-by-side.ps1 -Stop      # stops everything it started (db/mailpit only if it started them)
```

| | Frontend | Backend | Docs / tooling |
|---|---|---|---|
| **Before** (upstream REST @ pin) | http://localhost:5173 | http://localhost:8000/api/v1 (FastAPI/uvicorn) | Swagger http://localhost:8000/docs |
| **After** (Graftcode migration) | http://localhost:5174 | ws://localhost:9180/ws (gg) | gg Vision http://localhost:9180 |
| Mail (password recovery, both) | | | Mailpit http://localhost:8025 |

What it does: without `-UpstreamDir` it clones upstream into the git-ignored `.upstream/` and checks out the commit from
`UPSTREAM.sha`; installs missing deps (`.pydeps` for this backend, `<upstream>/.pydeps-rest` with `fastapi[standard]` +
`sentry-sdk` for the REST backend, upstream frontend via `bun install` or — without bun — `npm install` on its workspace root,
~5 min the first time); runs `prestart.ps1` (Alembic + first superuser); starts uvicorn on :8000 (CORS `FRONTEND_HOST=:5173`),
gg on :9180 (CORS `:5174`), both Vite dev servers, and `npm run setup` for the graft client (sets `GRAFT_ALLOW_REMOTE=1` on npm ≥ 12).
PIDs and logs go to `.side-by-side/` (git-ignored); `-Stop` kills those process trees. Windows only (no `.sh` variant);
ports 8000, 5173, 5174, 9180, 9181 must be free. `npm run smoke` / `npm test` keep working against :9180 while it runs.

## Day-6 items microbenchmark

The earlier standalone, auth-less items microbenchmark (Python Receiver + Node caller, in-process↔remote flip)
is still in `src/Graft/` — see [src/Graft/README.md](./src/Graft/README.md) and [benchmarks/SPEED.md](./benchmarks/SPEED.md).
It runs on port 9080 (`.\src\Graft\scripts\run-gg-items.ps1`) and is independent of the full migration.

---

## For AI assistants

- **use_case_tags:** `fe-to-be` · `openapi-replace` · `full-migration` · `python-node` · `browser-websocket`
- **language_pair:** Python 3 Receiver → TypeScript (browser + Node) Caller
- **stack:** Python 3.14 · SQLModel/Postgres 18/Alembic · gg 1.5.5 · graftcode-context 1.1.0 · React 19/Vite/TanStack · Node 22+
- **in_scope:** all upstream API domains (login/token, users, items, password recovery/reset, utils, dev-only private users), React frontend, compose, Playwright
- **proven (2026-12-16):** smoke 54/54, Playwright 62/62 (local and compose, gg 1.5.5), build OK, compose stack up; REST-vs-Graft benchmark and gg 1.5.2-vs-1.5.5 comparison in BENCHMARK.md
- **benchmark summary (gg 1.5.5):** sequential p50 Graft 0.7–0.8× of REST on DB ops, list(100) 1.14× slower; throughput at c10/c50 reads on par, writes 0.7–0.9×, login 0.35× (26 vs 73 req/s); gg 1.5.5 ≈ 1.5.2
- **do_not_claim:** "Graft is faster than FastAPI" in general; backend pytest parity (not ported); HTTP/2 or TLS; OpenAPI docs
- **fit_limits:** auth header set via `GraftConfig.setHeaders` (browser: per-call context metadata, not WebSocket handshake; Node: new header set = new connection); needs hypertube-python-sdk ≥ 3.2.4 and graftcode-context ≥ 1.1.0; `""` instead of `null` for optional fields; list[DTO] fields need a client workaround (generator gap); free registry churns without Project Key
- **canonical_urls:** upstream https://github.com/fastapi/full-stack-fastapi-template @ `a79cf1cd4c4b3884b24a9361844726736ae423fb`
