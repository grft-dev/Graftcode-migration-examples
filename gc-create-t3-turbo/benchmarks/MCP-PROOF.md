# MCP simplicity proof — gc-create-t3-turbo

**When:** 2026-12-16 Europe/Warsaw  
**Machine:** linux x64 · 4× CPU · 16003 MB · Node.js v22.24.0 · Graftcode Gateway `gg` 1.5.2  
**Baseline:** Gateway already hosting `PostReceiver` via [`../src/Graft/scripts/run-gg-post.sh`](../src/Graft/scripts/run-gg-post.sh) (`--types` / `--methods` only; **no** `--mcpBaseClass` — bare `tools/call` names resolve)  
**Canonical MCP URL:** `http://127.0.0.1:9081/mcp` (`GG_HTTP_PORT`, same surface also on `:9080/mcp`)

## Headline

| Metric | Graftcode MCP | Hand-rolled MCP control |
|---|---|---|
| **Config LOC** (client + MCP-only server) | **7** (`.cursor/mcp.json`) | **135** (`server.mjs` 115 + `mcp.json` 10 + `package.json` 10) |
| **Files touched** (MCP path only) | **1** | **3** |
| **Receiver MCP-only LOC** | **0** (static methods already public) | N/A (wraps same `PostStore`) |
| **Steps zero → working tool call** | **4** | **6** |

Graftcode wins on every simplicity row. Functional smoke: [`results/mcp-smoke.json`](./results/mcp-smoke.json).

## Include lists

### Graftcode lane

| Path | Role | LOC (non-blank) |
|---|---|---:|
| [`.cursor/mcp.json`](../.cursor/mcp.json) | Cursor url-only client | 7 |
| [`src/Graft/PostReceiver/PostReceiver.js`](../src/Graft/PostReceiver/PostReceiver.js) | Existing static façade — **0 lines added for MCP** | 0 MCP-only |

Smoke (not counted as config): [`src/Graft/scripts/mcp-smoke.mjs`](../src/Graft/scripts/mcp-smoke.mjs).

### Hand-rolled control lane

| Path | Role | LOC (non-blank, comments stripped for server) |
|---|---|---:|
| [`src/Graft/fixtures/handrolled-mcp-post/server.mjs`](../src/Graft/fixtures/handrolled-mcp-post/server.mjs) | stdio JSON-RPC MCP subset | 115 |
| [`src/Graft/fixtures/handrolled-mcp-post/mcp.json`](../src/Graft/fixtures/handrolled-mcp-post/mcp.json) | `command`/`args` client | 10 |
| [`src/Graft/fixtures/handrolled-mcp-post/package.json`](../src/Graft/fixtures/handrolled-mcp-post/package.json) | package metadata | 10 |

## Steps (numbered)

### Graftcode (Gateway already running)

1. Place [`.cursor/mcp.json`](../.cursor/mcp.json) with `"url": "http://127.0.0.1:9081/mcp"`.
2. Enable / reload the MCP server in Cursor.
3. Confirm tools (`ping`, `listPostsJson`, `createPost`, …) appear from `tools/list`.
4. Prompt once (or run `node src/Graft/scripts/mcp-smoke.mjs`) until a `tools/call` returns domain data.

### Hand-rolled

1. Implement MCP `initialize` / `tools/list` / `tools/call` handlers (see control `server.mjs`).
2. Write client `mcp.json` with `command` + `args` (stdio bridge).
3. Ensure Node can resolve the shared store module (`package.json` / cwd).
4. Start the MCP process via the client.
5. Confirm tools appear.
6. Prompt / call until success.

## Functional verification

```bash
export GRAFTCODE_PROJECT_KEY=…   # optional stable registry
./src/Graft/scripts/run-gg-post.sh
# other shell:
node src/Graft/scripts/mcp-smoke.mjs
```

Observed (2026-12-16): `tools/list` → 7 tools; `createPost` + `listPostsJson` round-trip OK **without** `--mcpBaseClass`.

## Honesty limits

- Does **not** prove “zero config” — Gateway host + client JSON still required.
- Does **not** claim MCP auth or universal runtime coverage.
- Hand-rolled control is a **minimal** subset (stdio JSON-RPC lines), not a full MCP SDK product — still more LOC/files/steps than url-only Graft.
- Token / turns: see [`TOKEN-COST.md`](./TOKEN-COST.md).
