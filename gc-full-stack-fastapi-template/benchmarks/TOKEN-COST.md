# Agent task token cost — Lane A Graft MCP vs Lane B REST/OpenAPI

**Date:** 2026-12-16 (Europe/Warsaw)  
**Machine:** same loopback VM as Day-6 speed pack (Linux x86_64)  
**Gateway / REST:** `gg` 1.5.2 on `:9080`/`:9081` · FastAPI control on `:8090`  
**Raw:** [`results/mcp-token-harness.json`](./results/mcp-token-harness.json)  
**Simplicity:** [MCP-PROOF.md](./MCP-PROOF.md)

## Fixed task (identical wording every lane)

> Using available tools only: list items, then create an item titled `mcp-proof` with description `hello`, then list again and report the new id and count.

## Lanes

| Lane | Setup |
|---|---|
| **(A) Graftcode MCP** | Gateway hosting `ItemReceiver`; scripted MCP client against `http://127.0.0.1:9081/mcp` (same surface as `.cursor/mcp.json`) |
| **(B) REST / OpenAPI exploration** | FastAPI items control; agent may use `openapi.json` **and** in-repo `README.md`; no MCP |

Optional thicker MCP (hand-rolled FastMCP) is a **simplicity** control in MCP-PROOF — not re-run as a third token lane here.

---

## § Scripted harness (primary)

**Runner:** `node src/Graft/scripts/token-harness.mjs`  
**What is counted:** estimated **context tokens** = fixed task prompt + discovery artifacts + call transcripts (MCP JSON-RPC or HTTP bodies).  
**Tokenizer:** `ceil(chars/4)` · **confidence:** `rough` (not provider billing tokens).  
**Run time (Europe/Warsaw):** 2026-12-16 12:36

| Field | Lane A (Graft MCP) | Lane B (REST + OpenAPI + README) |
|---|---:|---:|
| Success | yes | yes |
| Wall time | **73 ms** | 10 ms |
| Round-trips (`tools/list`+`call` or HTTP) | 4 | 4 |
| Discovery artifact tokens (est.) | **1424** (`tools/list`) | **2222** (README 1205 + OpenAPI 1017) |
| Total context tokens (est.) | **2271** | **2426** |
| B / A total context | — | **~1.07×** |
| B / A discovery | — | **~1.56×** |

### Method notes (do not over-claim)

- This is a **scripted context-size** estimate, not Cursor/OpenAI/Anthropic billed usage.
- Lane B includes showcase `README.md` because the design allows README exploration without MCP. **OpenAPI-only** on this tiny control is ~1017 tokens — smaller than MCP `tools/list` (~1424) because the control exposes only 4 paths; a full-template OpenAPI would flip that comparison.
- Lane A `tools/list` returns schemas for **all eight** filtered methods, not only list/create.
- Wall time favors HTTP on loopback; token/discovery cost is the claim under test, not latency.
- Do **not** cite marketing “60% fewer AI tokens.”

Reproduce:

```bash
# Gateway + REST control already up
OUT_JSON=benchmarks/results/mcp-token-harness.json node src/Graft/scripts/token-harness.mjs
```

---

## § Cursor UI estimate protocol (secondary)

Use the same fixed task, same machine/day window, **fresh chat per lane**, same model.

### Protocol

1. Start Gateway (`run-gg-items.sh`) and, for Lane B only, REST control (`REST_PORT=8090 python3 server.py`).
2. **Lane A chat:** ensure `.cursor/mcp.json` is enabled; disable unrelated MCP servers; paste the fixed task; allow only MCP tools.
3. **Lane B chat (new):** disable Graft MCP; paste the fixed task; allow fetch/curl + reading in-repo OpenAPI/README only.
4. Record from Cursor’s UI (whatever the build exposes): estimated cost and/or token counts, turns until correct final answer, wall time, tool-call count, success yes/no.
5. Screenshot or copy the UI numbers into the table below; keep transcripts out of git if they contain secrets.

### Results template

| Field | Lane A (UI) | Lane B (UI) |
|---|---|---|
| Model | _pending_ | _pending_ |
| Prompt tokens (UI) | _pending_ | _pending_ |
| Completion tokens (UI) | _pending_ | _pending_ |
| Cost estimate (UI) | _pending_ | _pending_ |
| Turns until success | _pending_ | _pending_ |
| Wall time | _pending_ | _pending_ |
| Tool / HTTP calls | _pending_ | _pending_ |
| Success? | _pending_ | _pending_ |
| Confidence | UI estimate | UI estimate |

**This PR environment:** headless cloud agent — **Cursor UI cost panel not available**; rows left `pending`. Scripted § above is the measured primary source. Fill UI rows when running the protocol in Desktop Cursor.

---

## Claims gate

**Allowed:** publish raw scripted estimates above; say Lane A discovery was ~1.56× smaller than Lane B (README+OpenAPI) on this pack; say total context was ~1.07× in favor of A with disclosed tokenizer; simplicity wins in MCP-PROOF.

**Do not claim:** billed provider tokens; universal “MCP always fewer tokens than REST”; site “60% fewer AI tokens”; UI numbers until the template is filled.
