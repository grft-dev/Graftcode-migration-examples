# Benchmark — upstream FastAPI (REST) vs Graftcode migration (gg 1.5.5, header auth)

Measured 2026-12-16 on Michał's workstation (Europe/Malta, UTC+1): gg 1.5.5 run 18:09–18:31, gg 1.5.2 re-run
18:32–18:54 (same machine state, same REST server, same DB, back to back). Raw data (every repetition):
[rest-vs-graft-gg1.5.5.json](./benchmarks/fullstack/rest-vs-graft-gg1.5.5.json) (+ [.md](./benchmarks/fullstack/rest-vs-graft-gg1.5.5.md)),
[rest-vs-graft-gg1.5.2-rerun.json](./benchmarks/fullstack/rest-vs-graft-gg1.5.2-rerun.json) (+ [.md](./benchmarks/fullstack/rest-vs-graft-gg1.5.2-rerun.md)).
The first measurement (gg 1.5.2, JWT as a method argument, 13:36–14:01, noisier machine) is kept as
[rest-vs-graft-gg1.5.2.json](./benchmarks/fullstack/rest-vs-graft-gg1.5.2.json) (+ .md).
Script: [frontend/scripts/bench-rest-vs-graft.mjs](./frontend/scripts/bench-rest-vs-graft.mjs) (`GG_LABEL` names the output files).

## Setup

| | |
|---|---|
| Machine | Intel Core Ultra 7 265H (16 logical CPUs), 63.5 GB RAM, Windows 11 Business |
| Client | Node.js 24.18.0, same machine (loopback) |
| REST server | **unmodified upstream** `app.main:app` (FastAPI 0.168.1, uvicorn 0.58.0 + httptools, 1 worker, access log off, Python 3.14.6) on :8000 |
| Graft server | `backend/graft_api.py` (same models/crud/security code) in Graftcode Gateway **gg 1.5.5** (prerelease; 1.5.2 for the comparison), `--runtime python`, on :9180 |
| Database | the **same** Postgres 18 container (Docker Desktop / WSL2), same `SECRET_KEY`, same seeded user + 100 items |
| REST client | `node:http` keep-alive agent, TCP_NODELAY, JSON parse of every response |
| Graft client | generated `graft-api` npm package over WebSocket, `GraftConfig.stateless = true` (as the frontend), DTOs converted to plain objects (as the frontend); **auth: `GraftConfig.setHeaders({Authorization: "Bearer …"})` once after login**, the backend reads it from `graftcode-context` 1.1.0 (`RequestContext`) — no token argument |

Method per operation and transport: warm-up 200 calls → 2000 sequential calls (p50/p95/p99) → 10 s at
concurrency 10 → 10 s at concurrency 50 (req/s, p95). **3 repetitions, median reported**; the transport order
alternates per repetition. Login uses 20 warm-up + 300 sequential calls (argon2 hashing makes 2000 × 3 × 2 impractical).
`create` / `delete` work on temporary items (delete consumes ids created untimed beforehand); `update`/`read` hit one fixed item.

## Results — REST vs Graft (gg 1.5.5), median of 3

Sequential latency, ms (Graft/REST < 1 = Graft faster):

| op | REST p50 | Graft p50 | Graft/REST | REST p95 | Graft p95 | REST p99 | Graft p99 |
|---|---:|---:|---:|---:|---:|---:|---:|
| health | 0.252 | 0.137 | 0.54× | 0.373 | 0.229 | 0.474 | 0.351 |
| login | 39.259 | 38.813 | 0.99× | 41.863 | 40.968 | 44.885 | 42.787 |
| me | 2.048 | 1.442 | 0.70× | 2.760 | 1.885 | 3.300 | 2.471 |
| list (100 items) | 4.289 | 4.910 | 1.14× | 5.174 | 5.952 | 6.553 | 7.404 |
| read | 2.486 | 1.787 | 0.72× | 3.201 | 2.385 | 4.292 | 2.984 |
| update | 3.888 | 3.079 | 0.79× | 4.813 | 3.843 | 6.615 | 5.367 |
| create | 4.647 | 3.850 | 0.83× | 5.793 | 5.130 | 7.129 | 6.880 |
| delete | 3.698 | 2.912 | 0.79× | 4.577 | 3.614 | 5.902 | 4.232 |

Throughput under concurrency (Graft/REST > 1 = Graft faster), p95 in ms:

| op | REST c10 req/s | Graft c10 req/s | Graft/REST | REST c10 p95 | Graft c10 p95 | REST c50 req/s | Graft c50 req/s | Graft/REST | REST c50 p95 | Graft c50 p95 |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| health | 7023 | 7752 | 1.10× | 1.76 | 1.69 | 7222 | 7897 | 1.09× | 8.84 | 7.42 |
| login | 73 | 26 | 0.35× | 155.60 | 408.71 | 72 | 26 | 0.36× | 1014.38 | 1964.77 |
| me | 648 | 699 | 1.08× | 21.42 | 16.93 | 648 | 702 | 1.08× | 119.64 | 82.84 |
| list (100 items) | 294 | 225 | 0.77× | 42.03 | 49.40 | 285 | 223 | 0.78× | 274.01 | 242.94 |
| read | 552 | 533 | 0.97× | 23.10 | 21.09 | 544 | 535 | 0.98× | 144.68 | 106.07 |
| update | 358 | 317 | 0.89× | 35.10 | 36.25 | 364 | 315 | 0.87× | 286.97 | 180.98 |
| create | 354 | 261 | 0.74× | 35.14 | 43.56 | 356 | 258 | 0.72× | 289.49 | 214.86 |
| delete | 403 | 349 | 0.87× | 32.56 | 33.81 | 463 | 319 | 0.69× | 121.91 | 204.11 |

## Graft 1.5.2 vs 1.5.5 (same session, same REST server and DB, both with header auth)

Both gateways ran the **same** `graft_api.py` (auth from the `Authorization` header via graftcode-context 1.1.0) and the same client,
one after the other (1.5.5 first). Ratio = 1.5.5 / 1.5.2 (p50/p95: < 1 = 1.5.5 faster; req/s: > 1 = 1.5.5 faster).

| op | p50 1.5.2 | p50 1.5.5 | ratio | p95 1.5.2 | p95 1.5.5 | c10 rps 1.5.2 | c10 rps 1.5.5 | ratio | c50 rps 1.5.2 | c50 rps 1.5.5 | ratio |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| health | 0.129 | 0.137 | 1.06× | 0.197 | 0.229 | 7780 | 7752 | 1.00× | 7817 | 7897 | 1.01× |
| login | 38.855 | 38.813 | 1.00× | 41.120 | 40.968 | 26 | 26 | 1.00× | 26 | 26 | 1.00× |
| me | 1.489 | 1.442 | 0.97× | 1.852 | 1.885 | 695 | 699 | 1.01× | 694 | 702 | 1.01× |
| list (100 items) | 4.920 | 4.910 | 1.00× | 5.707 | 5.952 | 224 | 225 | 1.00× | 224 | 223 | 1.00× |
| read | 1.880 | 1.787 | 0.95× | 2.474 | 2.385 | 534 | 533 | 1.00× | 517 | 535 | 1.03× |
| update | 3.064 | 3.079 | 1.00× | 3.892 | 3.843 | 319 | 317 | 0.99× | 319 | 315 | 0.99× |
| create | 3.713 | 3.850 | 1.04× | 5.001 | 5.130 | 252 | 261 | 1.04× | 252 | 258 | 1.02× |
| delete | 2.886 | 2.912 | 1.01× | 3.940 | 3.614 | 342 | 349 | 1.02× | 350 | 319 | 0.91× |

**Result: no measurable performance difference between gg 1.5.2 and 1.5.5** — nearly every ratio is within ±5 % (the run-to-run noise
of this machine; the one outlier is `delete` at c50, 0.91×, and sub-millisecond `health` p50/p95), including login throughput (26 req/s at c10 and c50 for both; ~39 ms per login is argon2) and concurrency
(health ~7.7–7.8k req/s, DB-bound ops identical). The REST side of the two sessions was also equal (e.g. health 7023 vs 7100 req/s),
so the comparison is clean. 1.5.5 brings features (see MIGRATION.md → *gg 1.5.5*), not speed.

Earlier session (gg 1.5.2, JWT as argument, noisier machine, REST p50 / Graft p50 / c10 rps REST / c10 rps Graft / c50 rps REST / c50 rps Graft)
— absolute numbers were 30–60 % lower for **both** transports; do not compare absolute values across sessions:

| op | REST p50 | Graft p50 | REST c10 | Graft c10 | REST c50 | Graft c50 |
|---|---:|---:|---:|---:|---:|---:|
| health | 0.351 | 0.249 | 6594 | 4473 | 6688 | 4574 |
| login | 43.449 | 41.940 | 48 | 23 | 42 | 24 |
| me | 4.228 | 2.325 | 429 | 461 | 450 | 437 |
| list (100 items) | 6.071 | 7.735 | 214 | 135 | 202 | 147 |
| read | 4.118 | 3.088 | 354 | 350 | 348 | 355 |
| update | 7.519 | 4.577 | 261 | 225 | 230 | 200 |
| create | 8.736 | 5.800 | 252 | 166 | 246 | 193 |
| delete | 5.917 | 3.931 | 286 | 266 | 361 | 255 |

## Conclusions

- **Single-caller latency: Graft is lower for 7 of 8 operations** — about 0.7–0.8× of REST for the DB calls (`me`, `read`, `update`,
  `create`, `delete`; 0.6–0.8 ms saved) and 0.54× for the health check. Reading the header from graftcode-context costs nothing visible:
  the numbers equal the earlier token-argument variant.
- **`list` (100 items) is slower on Graft (1.14× p50).** Each item is a typed DTO; the frontend-style conversion to plain objects plus the
  list-field workaround (see MIGRATION.md, generator gap) cost more than one JSON parse.
- **Throughput under load (quiet machine): reads are on par or better, writes lower.** `health` Graft 1.10×, `me` 1.08×, `read` 0.97–0.98×;
  `update` 0.87–0.89×, `create` 0.72–0.74×, `list` 0.77–0.78×, `delete` 0.69–0.87×. `login` is 0.35× (26 vs 73 req/s): uvicorn runs
  sync endpoints in a 40-thread pool so argon2 (releases the GIL) runs in parallel, the gg Python runtime executes calls much more serially.
  Not verified at gg source level.
- **Login is dominated by password hashing (~39 ms)**; transport differences vanish in sequential mode (0.99×).
- **gg 1.5.5 ≈ gg 1.5.2** in this benchmark (table above).

## Caveats (read before quoting)

- Loopback only, one machine, client and servers compete for the same CPUs; no network latency, no TLS.
- The database dominates most operations; differences are a few ms out of 3–9 ms.
- Windows workstation with other software running (Docker Desktop with unrelated containers). The first (13:36) session was clearly noisier than
  the 18:09–18:54 sessions (REST health 6.6k vs 7.1k req/s, `me` 4.2 vs 2.0 ms), hence the median of 3 and the same-session 1.5.2/1.5.5 comparison.
- gg 1.5.5 and 1.5.2 were measured sequentially, not interleaved; machine drift between the two 22-min blocks cannot be excluded, but REST (unchanged) was equal in both.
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
