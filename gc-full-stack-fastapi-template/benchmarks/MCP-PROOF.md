# MCP simplicity proof — `gc-full-stack-fastapi-template`

**Date:** 2026-12-16 (Europe/Warsaw)  
**Gateway:** Graftcode `gg` 1.5.2  
**Receiver:** Python `item_receiver.ItemReceiver` (`@staticmethod` only)  
**Baseline host:** Gateway already running via `./src/Graft/scripts/run-gg-items.sh`  
**Companion:** [TOKEN-COST.md](./TOKEN-COST.md) · raw smoke/harness under [`results/`](./results/)

## Functional smoke

```bash
# terminal A
export GRAFTCODE_PROJECT_KEY=…   # optional; never commit
./src/Graft/scripts/run-gg-items.sh

# terminal B
node src/Graft/scripts/mcp-smoke.mjs
```

| Check | Result |
|---|---|
| `POST /mcp` initialize | OK (`mcp-session-id` issued) |
| `tools/list` | `ping`, `list_items_json`, `get_item_json`, `create_item`, `update_item`, `delete_item`, `count_items`, `reset_store` |
| `tools/call` create + list | OK — domain ids (not stubs) |
| `--mcpBaseClass` | **Not required** with `--types item_receiver.ItemReceiver` + `--methods …` |

Canonical MCP URL (this showcase): `http://127.0.0.1:9081/mcp` (`GG_HTTP_PORT`, matches `.cursor/mcp.json`). Vision / WS stay on `:9080`.

## Simplicity table (cold client config → first successful tool call)

Include lists below. Counts are non-blank lines.

| Metric | Graftcode MCP | Hand-rolled FastMCP control | Notes |
|---|---:|---:|---|
| **Config LOC** | **7** (`.cursor/mcp.json`) | **22** code LOC (`fixtures/handrolled-mcp/mcp_server.py`) + stdio client block (`command`/`args`) | Graft = url-only; hand-rolled needs SDK wiring |
| **Files touched (MCP path)** | **1** | **2+** (server file + client config; venv/deps) | Receiver unchanged for Graft |
| **Steps zero → working `tools/call`** | **3** | **5** | See step lists |
| **Receiver MCP-only LOC** | **0** | N/A (wrappers duplicate surface) | Static façade already public |

### Graftcode steps (Gateway already hosting)

1. Keep/enable `.cursor/mcp.json` (`url` → `…/mcp`).
2. Confirm tools appear (Cursor MCP panel) **or** run `node src/Graft/scripts/mcp-smoke.mjs`.
3. One agent prompt / smoke `tools/call`.

### Hand-rolled FastMCP steps (fair control)

1. Add `mcp_server.py` tool wrappers (see fixture).
2. Create venv; `pip install mcp`.
3. Point Cursor/Claude at `command` + `args` (stdio), not a URL.
4. Restart MCP client / reload servers.
5. Call a tool.

### OpenAPI → MCP (narrative control)

A generator path would still need: export/serve OpenAPI, generator config, generated server process, plus client config — more files than Graft’s one `url` field. Not re-implemented here; the **hand-rolled FastMCP** fixture is the measured thicker-MCP LOC control (same pattern as [graftcode-demos `community/py-ai-backend`](https://github.com/grft-dev/graftcode-demos/tree/main/community/py-ai-backend)).

## Include lists

**Graftcode lane**

- `.cursor/mcp.json`
- (host already) `src/Graft/scripts/run-gg-items.sh` — documents MCP URL; no `--mcpBaseClass`

**Hand-rolled control**

- `src/Graft/fixtures/handrolled-mcp/mcp_server.py`

**Receiver**

- `src/Graft/ItemReceiver/item_receiver.py` — **0** lines added for MCP

## Honesty limits

- Does **not** prove MCP auth, Project Key as call authorization, or every Gateway runtime.
- Does **not** claim “zero config” — Gateway host + client JSON still required.
- Token / turn measurements: [TOKEN-COST.md](./TOKEN-COST.md) — do not cite marketing “60% fewer AI tokens.”
