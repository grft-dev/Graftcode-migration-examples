# Benchmark — upstream FastAPI (REST) vs Graftcode migration

Measured 2026-12-16 (13:36–14:01 Europe/Warsaw) on Michał's workstation. Raw data:
[benchmarks/fullstack/rest-vs-graft.json](./benchmarks/fullstack/rest-vs-graft.json) (every repetition),
generated table: [benchmarks/fullstack/rest-vs-graft.md](./benchmarks/fullstack/rest-vs-graft.md).
Script: [frontend/scripts/bench-rest-vs-graft.mjs](./frontend/scripts/bench-rest-vs-graft.mjs).

## Setup

| | |
|---|---|
| Machine | Intel Core Ultra 7 265H (16 logical CPUs), 63.5 GB RAM, Windows 11 Business |
| Client | Node.js 24.18.0, same machine (loopback) |
| REST server | **unmodified upstream** `app.main:app` (FastAPI 0.168.1, uvicorn 0.58.0 + httptools, 1 worker, access log off, Python 3.14.6) on :8000 |
| Graft server | `backend/graft_api.py` (same models/crud/security code) in Graftcode Gateway gg 1.5.2, `--runtime python`, on :9180 |
| Database | the **same** Postgres 18 container (Docker Desktop / WSL2), same `SECRET_KEY`, same seeded user + 100 items |
| REST client | `node:http` keep-alive agent, TCP_NODELAY, JSON parse of every response |
| Graft client | generated `graft-api` npm package over WebSocket, `GraftConfig.stateless = true` (as the frontend), DTOs converted to plain objects (as the frontend) |

Method per operation and transport: warm-up 200 calls → 2000 sequential calls (p50/p95/p99) → 10 s at
concurrency 10 → 10 s at concurrency 50 (req/s, p95). **3 repetitions, median reported**; the transport order
alternates per repetition. Login uses 20 warm-up + 300 sequential calls (argon2 hashing makes 2000 × 3 × 2 impractical).
`create` / `delete` work on temporary items (delete consumes ids created untimed beforehand); `update`/`read` hit one fixed item.

## Results (median of 3)

Sequential latency, ms (Graft/REST < 1 = Graft faster):

| op | REST p50 | Graft p50 | Graft/REST | REST p95 | Graft p95 | REST p99 | Graft p99 |
|---|---:|---:|---:|---:|---:|---:|---:|
| health | 0.351 | 0.249 | 0.71× | 0.501 | 0.418 | 0.599 | 0.563 |
| login | 43.449 | 41.940 | 0.97× | 51.995 | 47.465 | 58.974 | 52.271 |
| me | 4.228 | 2.325 | 0.55× | 5.831 | 4.274 | 6.873 | 5.329 |
| list (100 items) | 6.071 | 7.735 | 1.27× | 7.496 | 11.161 | 8.444 | 13.920 |
| read | 4.118 | 3.088 | 0.75× | 6.007 | 4.726 | 6.850 | 5.568 |
| update | 7.519 | 4.577 | 0.61× | 10.901 | 6.993 | 12.762 | 8.158 |
| create | 8.736 | 5.800 | 0.66× | 11.998 | 8.568 | 13.983 | 10.829 |
| delete | 5.917 | 3.931 | 0.66× | 8.745 | 5.802 | 10.187 | 6.826 |

Throughput under concurrency (Graft/REST > 1 = Graft faster), p95 in ms:

| op | REST c10 req/s | Graft c10 req/s | Graft/REST | REST c10 p95 | Graft c10 p95 | REST c50 req/s | Graft c50 req/s | Graft/REST | REST c50 p95 | Graft c50 p95 |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| health | 6594 | 4473 | 0.68× | 1.9 | 3.3 | 6688 | 4574 | 0.68× | 8.9 | 14.5 |
| login | 48 | 23 | 0.48× | 258.9 | 472.0 | 42 | 24 | 0.57× | 1808.9 | 2203.5 |
| me | 429 | 461 | 1.07× | 33.0 | 31.9 | 450 | 437 | 0.97× | 176.9 | 161.8 |
| list (100 items) | 214 | 135 | 0.63× | 62.6 | 93.3 | 202 | 147 | 0.73× | 400.9 | 403.2 |
| read | 354 | 350 | 0.99× | 39.3 | 42.7 | 348 | 355 | 1.02× | 229.0 | 188.1 |
| update | 261 | 225 | 0.86× | 51.8 | 60.6 | 230 | 200 | 0.87× | 440.0 | 324.1 |
| create | 252 | 166 | 0.66× | 53.1 | 80.5 | 246 | 193 | 0.78× | 414.5 | 331.4 |
| delete | 286 | 266 | 0.93× | 48.3 | 47.4 | 361 | 255 | 0.71× | 179.8 | 241.2 |

## Conclusions

- **Single-caller latency: Graft is lower for 6 of 8 operations** — about 0.55–0.75× of REST for the DB calls
  (`me`, `read`, `update`, `create`, `delete`) and 0.71× for the CPU-light health check. The saving is the
  per-request HTTP/JSON + FastAPI dependency/validation overhead (~1–3 ms here).
- **`list` (100 items) is slower on Graft (1.27× p50).** Each item is a typed DTO; the frontend-style conversion
  to plain objects plus the list-field workaround (see MIGRATION.md, generator gap) cost more than one JSON parse.
- **Throughput under load: REST is equal or better.** For DB-bound calls REST is 0.63–1.07× → roughly equal
  for `me`/`read`, lower for Graft on writes and `list`. For `login` REST handles ~2× the req/s. Our reading:
  uvicorn runs sync endpoints in a 40-thread pool (DB waits and argon2, which releases the GIL, overlap), while
  the gg Python runtime appears to execute calls much more serially. Not verified at gg source level.
- **Login is dominated by password hashing (~40 ms)**; transport differences vanish in sequential mode (0.97×).
- **Health check at c10/c50: REST ~6.6k req/s vs Graft ~4.5k req/s** — raw dispatch throughput of one uvicorn
  worker beats one gg instance on this machine.

## Caveats (read before quoting)

- Loopback only, one machine, client and servers compete for the same CPUs; no network latency, no TLS.
- The database dominates most operations; differences are a few ms out of 3–9 ms.
- Windows workstation with other software running (Docker Desktop with unrelated containers); repetition 3 of
  REST health dropped from ~6.6k to ~4.6k req/s — noise is real, hence median of 3.
- `stateless=true` over a single WebSocket per process; REST used up to 50 keep-alive connections.
- Node's built-in `fetch` (undici) showed a constant ~14–15 ms per **sequential** request against uvicorn on this
  Windows machine (a client artefact: `node:http` with keep-alive measured 0.43 ms for the same call), so the
  REST lane uses `node:http`. Browsers use their own HTTP stack; this bench does not measure browsers.
- Graft numbers include the DTO → plain object conversion the React app performs; REST numbers include JSON parse.
- Single process per side (1 uvicorn worker vs 1 gg). Scaling out (uvicorn `--workers`, several gg instances)
  was not measured.
- The earlier Day-6 items microbenchmark ([benchmarks/SPEED.md](./benchmarks/SPEED.md)) is a different
  setup (in-memory store, no auth, no DB) and is not comparable to these numbers.

## Reproduce (Windows PowerShell)

```powershell
docker compose up -d db mailpit
.\backend\scripts\prestart.ps1; .\backend\scripts\run-gg-backend.ps1        # terminal 1 (Graft, :9180)
# terminal 2: upstream REST server from a checkout of the pinned upstream commit
pip install --target ..\upstream\.pydeps-rest "fastapi[standard]"; # + the backend requirements
$env:PYTHONPATH="<upstream>\.pydeps-rest;<this>\.pydeps;<upstream>\backend"   # env vars from this .env
python -m uvicorn app.main:app --port 8000 --no-access-log --log-level warning     # cwd <upstream>\backend
# terminal 3
cd frontend; npm run setup; node scripts/bench-rest-vs-graft.mjs                 # ~25 min; REPS/N/DURATION_S env to shorten
```
