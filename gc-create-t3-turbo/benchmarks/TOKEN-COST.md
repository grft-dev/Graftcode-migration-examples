# Agent token / turns — gc-create-t3-turbo MCP

**When:** 2026-12-16 Europe/Warsaw  
**Machine:** linux x64 · 4× CPU · 16003 MB · Node.js v22.24.0 · Gateway `gg` 1.5.2  
**Fixed task (identical wording both lanes):**

> Using available tools only: list posts, then create a post titled `mcp-proof` with content `hello`, then list again and report the new id and count.

**Primary numbers:** scripted harness ([`results/mcp-token-harness.json`](./results/mcp-token-harness.json)) — confidence **`measured`**.  
**Secondary:** Cursor UI estimate protocol below — cloud agent UI token export unavailable; template left for local capture.

## Lanes

| Lane | Setup |
|---|---|
| **(A) Graftcode MCP** | `gg` hosting `PostReceiver`; client = [`.cursor/mcp.json`](../.cursor/mcp.json) url-only → `http://127.0.0.1:9081/mcp` |
| **(B) tRPC HTTP exploration** | Same `PostStore` via [`trpc-post-control`](../src/Graft/fixtures/trpc-post-control/); agent surface = README + control source + HTTP GET/POST (no MCP) |

Optional thicker MCP (Lane C): hand-rolled stdio server in [`handrolled-mcp-post`](../src/Graft/fixtures/handrolled-mcp-post/) — used for simplicity LOC in [`MCP-PROOF.md`](./MCP-PROOF.md); not required for the token A/B pass bar.

## Scripted results (`measured`)

Tokenizer: **chars/4** estimate over UTF-8 discovery surface + successful task transcript (no LLM). Raw chars included so others can re-tokenize.

| Field | Lane A (Graft MCP) | Lane B (tRPC explore) |
|---|---:|---:|
| Tokens (chars/4) | **1736** | **2703** |
| Characters | 6942 | 10810 |
| Tool calls | 4 (`tools/list` + 3× `tools/call`) | 0 |
| HTTP round-trips (task) | 5 (incl. init/session) | 4 |
| Estimated agent turns | **2** | **4** |
| Success | yes | yes |
| Transcript SHA-256 | `354074df…d20e6a` (UUID in body varies per run) | `c9efbda9…fafa28` |

**Ratio:** Lane B / Lane A tokens ≈ **1.56×** (A uses fewer tokens). A also uses fewer estimated turns (2 vs 4). Stores are `resetStore`’d before each lane so sizes stay stable; create ids still differ per run.

### What the harness counts

- **A:** fixed task + `.cursor/mcp.json` + full `tools/list` schemas + create/list call results.  
- **B:** fixed task + folder `README.md` + tRPC `server.mjs` + `client-smoke.mjs` + HTTP ping/list/create/list bodies.

Reproduce:

```bash
# Terminal A
./src/Graft/scripts/run-gg-post.sh

# Terminal B
cd src/Graft/fixtures/trpc-post-control && npm i && node server.mjs

# Terminal C
node src/Graft/scripts/token-harness.mjs
```

## Cursor UI estimate protocol (template)

Use when a desktop Cursor session can attach the Graft MCP server and a fresh chat per lane.

### How to capture

1. Fresh chat; **no** prior tool transcripts.
2. Same model for both lanes; record model id from the UI.
3. Lane A: enable server `gc-create-t3-turbo-posts` from `.cursor/mcp.json`; paste the fixed task only.
4. Lane B: disable MCP; allow terminal/fetch; paste the **same** fixed task; point at tRPC control on `:7070`.
5. On success, open Cursor’s usage / cost / token estimate for that chat (wording varies by Cursor build).
6. Record below; attach screenshot path under Project `media/` if publishing externally.

### Record sheet

| Field | Lane A | Lane B |
|---|---|---|
| Date (Europe/Warsaw) | _TBD — UI unavailable in this cloud run_ | _TBD_ |
| Cursor build / UI surface | | |
| Model | | |
| Prompt tokens (UI) | | |
| Completion tokens (UI) | | |
| Total / cost estimate (UI) | | |
| Turns until success | | |
| Wall time | | |
| Tool-call count (UI) | | |
| Success? | | |
| Confidence label | `UI estimate` | `UI estimate` |
| Screenshot / log path | | |

**This cloud run:** Cursor UI token export was **not obtainable** — leave rows blank above; rely on scripted `measured` table for publishable numbers. Local operators should fill the sheet and can add a follow-up commit without changing Receiver code.

## Pass bar (design)

| Criterion | Result |
|---|---|
| (A) fewer tokens **or** fewer turns than (B) | **Pass** — fewer tokens (1736 vs 2703) and fewer turns (2 vs 4) |
| Functional `tools/call` | **Pass** — see [`MCP-PROOF.md`](./MCP-PROOF.md) |

## Do not claim

- Site “60% fewer AI tokens” / unverified marketing ratios.
- “Always fewer tokens than REST/tRPC” outside this task/model/machine/tokenizer.
- That scripted chars/4 equals a vendor billing tokenizer — re-run with tiktoken/UI if you need billing parity.
- MCP replaces application auth (Project Key ≠ call authorization).
