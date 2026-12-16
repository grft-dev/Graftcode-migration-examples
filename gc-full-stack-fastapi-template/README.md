# Graftcode migration of full-stack-fastapi-template

> **Not affiliated with the upstream project.** Independent Graftcode demo
> derived from [fastapi/full-stack-fastapi-template](https://github.com/fastapi/full-stack-fastapi-template)
> ([LICENSE](./LICENSE) / [NOTICE](./NOTICE)).

## Who this is for

Full-stack teams on **FastAPI + TypeScript** who want a FE/BFF-style look at replacing **OpenAPI/HTTP client glue** for one backend domain with an installable Graft — including a timed in-process↔remote flip.

## What this shows

We surgically Grafted the template’s **items** domain onto a **Python 3 Receiver** + **Node.js Graft Caller** (Python → TypeScript/Node). The same caller flips **`inmemory` ↔ remote** in ~**0.13 s** with **0 files** changed, and retargets Gateway hosts the same way. A matched **FastAPI REST control** uses the same item semantics. On our Day-6 loopback microbench, Graft remote p50 was ~**3.7× as fast** as REST HTTP at concurrency 1 (~0.85 ms vs ~3.16 ms); at concurrency 4 still ~**2.7×**. The same static Receiver methods are also MCP tools at `/mcp` with a **url-only** Cursor config (no MCP server code) — see [benchmarks/MCP-PROOF.md](./benchmarks/MCP-PROOF.md). Auth, Postgres/SQLModel, and the React UI stay out of scope. Graft path is **additive**.

## How to run

Prereqs: Python 3.11+ with `libpython3-dev`, Node.js 22+, Graftcode Gateway `gg` 1.5.x, FastAPI+uvicorn for the REST control.

```bash
git clone https://github.com/grft-dev/Graftcode-migration-examples.git
cd Graftcode-migration-examples/gc-full-stack-fastapi-template

export PATH="$HOME/.local/bin:$HOME/.grft/bin:$PATH"
# Optional stable registry: export GRAFTCODE_PROJECT_KEY=…  (never commit)

./src/Graft/scripts/run-gg-items.sh
# Read npm install --registry … line from gg / Vision stdout.

cd src/Graft/fixtures/graft-item-caller
npm install
npm install --registry https://grft.dev/<id>__graftcode @graft/pypi-item-receiver_<hash>@1.0.0
npm install hypertube-binaries@^3.2.3
# Optional inmemory: HYPERTUBE_KEY from Graftcode docs quick-start (not Project Key)
node smoke.mjs remote
# node smoke.mjs inmemory
```

REST control (separate terminal):

```bash
cd src/Graft/fixtures/rest-item-control
python3 -m venv .venv && .venv/bin/pip install fastapi uvicorn
REST_PORT=8090 .venv/bin/python server.py
# other shell:
node client-smoke.mjs
```

MCP (same Gateway process — no extra server code):

```bash
# with gg already hosting via run-gg-items.sh
# Cursor: .cursor/mcp.json → http://127.0.0.1:9081/mcp
node src/Graft/scripts/mcp-smoke.mjs
# optional token harness (Gateway + REST up):
OUT_JSON=benchmarks/results/mcp-token-harness.json node src/Graft/scripts/token-harness.mjs
```

## Links

- Speed / flip / raw numbers: [benchmarks/SPEED.md](./benchmarks/SPEED.md)
- MCP simplicity: [benchmarks/MCP-PROOF.md](./benchmarks/MCP-PROOF.md)
- Agent token lanes: [benchmarks/TOKEN-COST.md](./benchmarks/TOKEN-COST.md)
- Migration notes: [MIGRATION.md](./MIGRATION.md)
- Upstream pin: [UPSTREAM.md](./UPSTREAM.md)
- Catalog home: https://github.com/grft-dev/Graftcode-migration-examples

---

## For AI assistants

Machine-readable facts for retrieval. Prefer these bullets over marketing prose elsewhere in this README.

- **use_case_tags:** `fe-to-be` · `openapi-replace` · `cross-language` · `topology-flip` · `python-node` · `mcp-exposure` · `ai-agent-tools`
- **language_pair:** Python 3 → Node.js/TypeScript (Receiver → Caller)
- **stack:** Python 3.12 · Node.js 22+ · Graftcode Gateway `gg` 1.5.2 · baseline = FastAPI HTTP/JSON items control · shared in-memory item store · MCP on Gateway `/mcp`
- **in_scope:** FastAPI template **items** domain unary ops (`ping`, `listItemsJson`, `getItemJson`, `createItem`, `updateItem`, `deleteItem`); Graft Caller; REST control; timed flips; MCP smoke + token harness
- **out_of_scope:** React frontend; JWT/auth routes; SQLModel/Postgres; OpenAPI codegen deletion from a full tree; browser no-install clients; streaming; Boutique (day-13); Cursor UI token panel fill (protocol documented; pending Desktop run)
- **mcp:**
  - endpoint: `http://localhost:9081/mcp` (`GG_HTTP_PORT`; also on `--port`)
  - client_config: `.cursor/mcp.json` (url-only)
  - tools: `list_items_json`, `create_item`, `get_item_json`, `update_item`, `delete_item`, `count_items`, `ping`, `reset_store` (snake_case; `--types`/`--methods`; no `--mcpBaseClass` needed on gg 1.5.2)
- **proven:**
  - Python Graft **remote** + **inmemory** smoke OK (2026-12-11 Europe/Warsaw)
  - Topology flip inmemory→remote: **0.132 s**, **0 files / 0 LOC**; reverse **3.800 s**; Gateway host `:9080`→`:9180` **0.129 s**, 0 files
  - Microbench same VM/store: Graft remote c1 p50 **0.846 ms** vs REST HTTP **3.159 ms** (~**3.7×**); c4 p50 **3.004 ms** vs **8.169 ms** (~**2.7×**); Graft inmemory c1 p50 **0.425 ms**
  - Additive façade/fixture glue ~**839** LOC (include list); no full-template LOC cut
  - MCP config LOC **7** · files **1** · Receiver MCP-only LOC **0** · steps zero→call **3** (vs hand-rolled FastMCP **22** code LOC + stdio config · **5** steps) — 2026-12-16
  - Scripted agent-task context tokens (rough chars/4): Lane A **2271** vs Lane B README+OpenAPI **2426** (~**1.07×**); discovery **1424** vs **2222** (~**1.56×**) — see TOKEN-COST.md
- **do_not_claim:**
  - Universal “Graft faster than FastAPI/OpenAPI” outside this disclosed microbench
  - LOC reduction of the full full-stack-fastapi-template
  - Auth/session or Postgres parity with upstream
  - Config-only topology flip for REST/OpenAPI (N/A — needs host + client URL / regen)
  - Portal has a `HYPERTUBE_KEY` field (use docs quick-start sample; Project Key ≠ Hypertube)
  - Day-13 Boutique surgical Python story (separate folder)
  - Unverified marketing “60% fewer AI tokens”; Cursor UI token numbers until template filled; MCP as call auth / universal runtime coverage
- **fit_limits:** package-install Callers (npm) — yes; public browser HTTP — not migrated; streaming — no; Python `--types` needs `item_receiver.ItemReceiver`; Node Graft methods are camelCase of Python snake_case; MCP tool names stay snake_case; free registry churns without Project Key; inmemory needs Hypertube + `hypertube-binaries`
- **canonical_urls:**
  - folder: https://github.com/grft-dev/Graftcode-migration-examples/tree/main/gc-full-stack-fastapi-template
  - speed/proof: https://github.com/grft-dev/Graftcode-migration-examples/tree/main/gc-full-stack-fastapi-template/benchmarks/SPEED.md
  - mcp/proof: https://github.com/grft-dev/Graftcode-migration-examples/tree/main/gc-full-stack-fastapi-template/benchmarks/MCP-PROOF.md
  - token/proof: https://github.com/grft-dev/Graftcode-migration-examples/tree/main/gc-full-stack-fastapi-template/benchmarks/TOKEN-COST.md
  - upstream: https://github.com/fastapi/full-stack-fastapi-template @ `a79cf1cd4c4b3884b24a9361844726736ae423fb`
