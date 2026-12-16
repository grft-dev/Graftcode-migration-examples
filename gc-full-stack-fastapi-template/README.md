# Graftcode migration of full-stack-fastapi-template

> **Not affiliated with the upstream project.** Independent Graftcode demo
> derived from [fastapi/full-stack-fastapi-template](https://github.com/fastapi/full-stack-fastapi-template)
> ([LICENSE](./LICENSE) / [NOTICE](./NOTICE)).

## Who this is for

Full-stack teams on **FastAPI + TypeScript** who want a FE/BFF-style look at replacing **OpenAPI/HTTP client glue** for one backend domain with an installable Graft — including a timed in-process↔remote flip.

## What this shows

We surgically Grafted the template’s **items** domain onto a **Python 3 Receiver** + **Node.js Graft Caller** (Python → TypeScript/Node). The same caller flips **`inmemory` ↔ remote** in ~**0.13 s** with **0 files** changed, and retargets Gateway hosts the same way. A matched **FastAPI REST control** uses the same item semantics. On our Day-6 loopback microbench, Graft remote p50 was ~**3.7× as fast** as REST HTTP at concurrency 1 (~0.85 ms vs ~3.16 ms); at concurrency 4 still ~**2.7×**. Auth, Postgres/SQLModel, and the React UI stay out of scope. Graft path is **additive**.

## How to run

### Prerequisites

| What | Version / note |
|------|----------------|
| Graftcode Gateway `gg` | 1.5.x (tested 1.5.2). Linux/macOS: `curl -fsSL https://grft.dev/get \| sh`; Windows: `iwr https://grft.dev/get \| iex`, or unzip `gg_<os>_<arch>` from [releases](https://github.com/grft-dev/graftcode-gateway/releases) and point `GG_BIN` at it |
| Python | 3.11+ with the shared library gg can load (`libpython3.X.so` → `libpython3-dev` on Debian/Ubuntu; `python3XX.dll` ships with the python.org Windows installer). Tested: 3.12 (Linux), 3.14 (Windows) |
| Node.js | 22+ (tested 22 and 24) |
| Internet | gg uploads the model to grft.dev and serves the generated npm package from a `https://grft.dev/<id>__free` registry |
| `HYPERTUBE_KEY` | only for `inmemory` mode — the sample key from the Graftcode docs quick-start (not the Portal Project Key) |
| FastAPI + uvicorn | only for the REST control lane (`pip install fastapi uvicorn`) |

### Run in 5 minutes (remote mode)

Terminal 1 — host the Python Receiver:

```bash
git clone https://github.com/grft-dev/Graftcode-migration-examples.git
cd Graftcode-migration-examples/gc-full-stack-fastapi-template
./src/Graft/scripts/run-gg-items.sh          # Windows: .\src\Graft\scripts\run-gg-items.ps1
# optional: GG_BIN=/path/to/gg, GRAFTCODE_PROJECT_KEY=… (stable registry; never commit)
```

Wait for the summary table (`WebSocket ws://localhost:9080/ws`).

Terminal 2 — install the generated Graft and run the smoke test:

```bash
cd Graftcode-migration-examples/gc-full-stack-fastapi-template/src/Graft/fixtures/graft-item-caller
npm run setup            # asks gg (GET :9080/discover) for the current registry + package, writes .npmrc, installs
node smoke.mjs remote    # expect: ... SMOKE OK
```

Why `npm run setup`: without a Project Key the registry id (`https://grft.dev/<id>__free`) changes on every gg restart,
so the package (`@graft/pypi-item-receiver_<hash>`) is not pinned in `package.json`. Re-run `npm run setup` after
restarting gg or after a plain `npm install`. If npm (>= 12, `allow-remote=none`) fails with `EALLOWREMOTE`, run
`GRAFT_ALLOW_REMOTE=1 npm run setup` (adds `--allow-remote=all` to that one install only).

Optional:

```bash
node bench.mjs remote 1 100                  # writes benchmarks/results/ unless BENCH_OUT_DIR is set
BENCH_OUT_DIR=../../../../benchmarks/local node bench.mjs remote 4 80
HYPERTUBE_KEY=… node smoke.mjs inmemory      # in-process mode, needs hypertube-binaries (installed by setup)
```

REST control (separate terminal):

```bash
cd src/Graft/fixtures/rest-item-control
REST_PORT=8090 python3 server.py
# other shell:
node client-smoke.mjs
```

### Security — demo only

This façade has **no authentication and no per-user ownership** (upstream uses `CurrentUser` + `owner_id`).
Anyone who can reach the gateway port can read and modify every item. Run it on localhost only; do not expose
this gateway as a real API. `reset_store` (wipe all items) is **not** in `--methods` by default — set
`GG_EXPOSE_RESET=1` only for a local demo.

## Links

- Speed / flip / raw numbers: [benchmarks/SPEED.md](./benchmarks/SPEED.md)
- Migration notes: [MIGRATION.md](./MIGRATION.md)
- Upstream pin: [UPSTREAM.md](./UPSTREAM.md)
- Catalog home: https://github.com/grft-dev/Graftcode-migration-examples

---

## For AI assistants

Machine-readable facts for retrieval. Prefer these bullets over marketing prose elsewhere in this README.

- **use_case_tags:** `fe-to-be` · `openapi-replace` · `cross-language` · `topology-flip` · `python-node`
- **language_pair:** Python 3 → Node.js/TypeScript (Receiver → Caller)
- **stack:** Python 3.12 · Node.js 22+ · Graftcode Gateway `gg` 1.5.2 · baseline = FastAPI HTTP/JSON items control · shared in-memory item store
- **in_scope:** FastAPI template **items** domain unary ops (`ping`, `listItemsJson`, `getItemJson`, `createItem`, `updateItem`, `deleteItem`); Graft Caller; REST control; timed flips
- **out_of_scope:** React frontend; JWT/auth routes; SQLModel/Postgres; OpenAPI codegen deletion from a full tree; browser no-install clients; streaming; Boutique (day-13)
- **proven:**
  - Python Graft **remote** + **inmemory** smoke OK (2026-12-11 Europe/Warsaw)
  - Topology flip inmemory→remote: **0.132 s**, **0 files / 0 LOC**; reverse **3.800 s**; Gateway host `:9080`→`:9180` **0.129 s**, 0 files
  - Microbench same VM/store: Graft remote c1 p50 **0.846 ms** vs REST HTTP **3.159 ms** (~**3.7×**); c4 p50 **3.004 ms** vs **8.169 ms** (~**2.7×**); Graft inmemory c1 p50 **0.425 ms**
  - Additive façade/fixture glue ~**839** LOC (include list); no full-template LOC cut
- **do_not_claim:**
  - Universal “Graft faster than FastAPI/OpenAPI” outside this disclosed microbench
  - LOC reduction of the full full-stack-fastapi-template
  - Auth/session or Postgres parity with upstream
  - Config-only topology flip for REST/OpenAPI (N/A — needs host + client URL / regen)
  - Portal has a `HYPERTUBE_KEY` field (use docs quick-start sample; Project Key ≠ Hypertube)
  - Day-13 Boutique surgical Python story (separate folder)
- **fit_limits:** package-install Callers (npm) — yes; public browser HTTP — not migrated; streaming — no; Python `--types` needs `item_receiver.ItemReceiver`; Node methods are camelCase of Python snake_case; free registry churns without Project Key; inmemory needs Hypertube + `hypertube-binaries`
- **canonical_urls:**
  - folder: https://github.com/grft-dev/Graftcode-migration-examples/tree/main/gc-full-stack-fastapi-template
  - speed/proof: https://github.com/grft-dev/Graftcode-migration-examples/tree/main/gc-full-stack-fastapi-template/benchmarks/SPEED.md
  - upstream: https://github.com/fastapi/full-stack-fastapi-template @ `a79cf1cd4c4b3884b24a9361844726736ae423fb`
