#!/usr/bin/env node
/**
 * Scripted token / surface harness for MCP proof (Lane A vs Lane B).
 *
 * Fixed task (same wording as TOKEN-COST.md):
 *   list posts → create title=mcp-proof content=hello → list again → report id+count
 *
 * Lane A: Graftcode Gateway MCP (tools/list + tools/call)
 * Lane B: tRPC HTTP exploration (README + control source in context + HTTP calls)
 *
 * Token math: OpenAI-style chars/4 estimate on UTF-8 strings (labeled `measured`).
 * Also emits raw character counts so others can recompute with another tokenizer.
 *
 * Prereqs:
 *   - gg hosting PostReceiver (run-gg-post.sh)
 *   - tRPC control: cd fixtures/trpc-post-control && node server.mjs
 *
 * Usage:
 *   node token-harness.mjs
 *   MCP_URL=… TRPC_URL=… node token-harness.mjs
 */
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "../../..");

const FIXED_TASK =
  "Using available tools only: list posts, then create a post titled `mcp-proof` with content `hello`, then list again and report the new id and count.";

const MCP_URL =
  process.env.MCP_URL ||
  `http://127.0.0.1:${process.env.GG_HTTP_PORT || "9081"}/mcp`;
const TRPC_URL =
  process.env.TRPC_URL ||
  `http://127.0.0.1:${process.env.TRPC_PORT || "7070"}`;
const PROTOCOL = process.env.MCP_PROTOCOL_VERSION || "2025-03-26";

/** @param {string} s */
function estimateTokens(s) {
  const chars = [...s].length;
  return { chars, tokens: Math.ceil(chars / 4) };
}

/** @param {string[]} parts */
function sumParts(parts) {
  const joined = parts.join("\n");
  const { chars, tokens } = estimateTokens(joined);
  return { chars, tokens, joined };
}

function fail(msg, detail) {
  console.error(`TOKEN HARNESS FAIL: ${msg}`);
  if (detail !== undefined) {
    console.error(
      typeof detail === "string" ? detail : JSON.stringify(detail, null, 2),
    );
  }
  process.exit(1);
}

/** @param {Headers} headers */
function sessionIdFrom(headers) {
  return headers.get("mcp-session-id") || headers.get("Mcp-Session-Id");
}

async function mcpRpc(sessionId, body, opts = {}) {
  const expectBody = opts.expectBody !== false;
  const headers = {
    "Content-Type": "application/json",
    Accept: "application/json, text/event-stream",
    "MCP-Protocol-Version": PROTOCOL,
  };
  if (sessionId) headers["Mcp-Session-Id"] = sessionId;
  const res = await fetch(MCP_URL, {
    method: "POST",
    headers,
    body: JSON.stringify(body),
  });
  const text = await res.text();
  const next = sessionIdFrom(res.headers) || sessionId;
  if (!expectBody) {
    if (!res.ok && res.status !== 202) fail(`MCP notif HTTP ${res.status}`, text);
    return { sessionId: next, json: null, raw: text };
  }
  if (!res.ok) fail(`MCP HTTP ${res.status}`, text);
  const json = text ? JSON.parse(text) : null;
  if (json?.error) fail("MCP JSON-RPC error", json.error);
  return { sessionId: next, json, raw: text };
}

function toolValue(result) {
  const structured = result?.structuredContent?.value;
  if (structured !== undefined && structured !== null) return structured;
  const text = result?.content?.[0]?.text;
  if (typeof text === "string") {
    try {
      return JSON.parse(text);
    } catch {
      return text;
    }
  }
  return undefined;
}

/** tRPC HTTP GET/POST helpers (no client lib — agent would curl/fetch) */
async function trpcQuery(proc) {
  const url = `${TRPC_URL}/${proc}`;
  const res = await fetch(url);
  const text = await res.text();
  if (!res.ok) fail(`tRPC ${proc} HTTP ${res.status}`, text);
  const json = JSON.parse(text);
  // standalone adapter: { result: { data: ... } }
  return { raw: text, data: json?.result?.data ?? json };
}

async function trpcMutate(proc, input) {
  const url = `${TRPC_URL}/${proc}`;
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });
  const text = await res.text();
  if (!res.ok) fail(`tRPC ${proc} HTTP ${res.status}`, text);
  const json = JSON.parse(text);
  return { raw: text, data: json?.result?.data ?? json };
}

async function laneA() {
  const parts = [];
  parts.push(`TASK: ${FIXED_TASK}`);
  parts.push(`CLIENT_CONFIG: ${readFileSync(path.join(ROOT, ".cursor/mcp.json"), "utf8")}`);

  let sessionId = null;
  ({ sessionId } = await mcpRpc(null, {
    jsonrpc: "2.0",
    id: 1,
    method: "initialize",
    params: {
      protocolVersion: PROTOCOL,
      capabilities: {},
      clientInfo: { name: "token-harness-a", version: "1.0.0" },
    },
  }));
  await mcpRpc(
    sessionId,
    { jsonrpc: "2.0", method: "notifications/initialized" },
    { expectBody: false },
  );

  // Reset store so transcript size is reproducible across runs (not counted in parts).
  await mcpRpc(sessionId, {
    jsonrpc: "2.0",
    id: 90,
    method: "tools/call",
    params: { name: "resetStore", arguments: {} },
  });

  const listed = await mcpRpc(sessionId, {
    jsonrpc: "2.0",
    id: 2,
    method: "tools/list",
    params: {},
  });
  parts.push(`TOOLS_LIST: ${listed.raw}`);

  const list1 = await mcpRpc(sessionId, {
    jsonrpc: "2.0",
    id: 3,
    method: "tools/call",
    params: { name: "listPostsJson", arguments: {} },
  });
  parts.push(`TOOL_CALL listPostsJson => ${list1.raw}`);

  const created = await mcpRpc(sessionId, {
    jsonrpc: "2.0",
    id: 4,
    method: "tools/call",
    params: {
      name: "createPost",
      arguments: { title: "mcp-proof", content: "hello" },
    },
  });
  parts.push(`TOOL_CALL createPost => ${created.raw}`);
  const newId = toolValue(created.json?.result);
  if (typeof newId !== "string" || !newId) fail("Lane A createPost id", created.json);

  const list2 = await mcpRpc(sessionId, {
    jsonrpc: "2.0",
    id: 5,
    method: "tools/call",
    params: { name: "listPostsJson", arguments: {} },
  });
  parts.push(`TOOL_CALL listPostsJson => ${list2.raw}`);
  const rawList = toolValue(list2.json?.result);
  const posts = typeof rawList === "string" ? JSON.parse(rawList) : rawList;
  if (!Array.isArray(posts) || !posts.some((p) => p.id === newId)) {
    fail("Lane A list missing post", posts);
  }

  const answer = `new_id=${newId}; count=${posts.length}`;
  parts.push(`FINAL: ${answer}`);

  const surface = sumParts(parts);
  return {
    lane: "A",
    label: "Graftcode MCP",
    success: true,
    toolCalls: 1 + 3, // tools/list + 3 tools/call
    httpRoundTrips: 5, // init + notif + list + 3 calls (notif counted lightly)
    estimatedAgentTurns: 2,
    newId,
    count: posts.length,
    tokens: surface.tokens,
    chars: surface.chars,
    confidence: "measured",
    tokenizer: "chars/4",
    transcriptSha256: createHash("sha256").update(surface.joined).digest("hex"),
  };
}

async function laneB() {
  const parts = [];
  parts.push(`TASK: ${FIXED_TASK}`);

  // Discovery surface an agent typically reads without MCP
  const readme = readFileSync(path.join(ROOT, "README.md"), "utf8");
  const controlServer = readFileSync(
    path.join(ROOT, "src/Graft/fixtures/trpc-post-control/server.mjs"),
    "utf8",
  );
  const controlSmoke = readFileSync(
    path.join(ROOT, "src/Graft/fixtures/trpc-post-control/client-smoke.mjs"),
    "utf8",
  );
  parts.push(`README:\n${readme}`);
  parts.push(`TRPC_SERVER_SOURCE:\n${controlServer}`);
  parts.push(`TRPC_CLIENT_SMOKE_SOURCE:\n${controlSmoke}`);

  // Reset store for reproducible transcript size (not counted in parts).
  await trpcMutate("resetStore", {});

  // Probe / explore
  const ping = await trpcQuery("ping");
  parts.push(`HTTP GET ${TRPC_URL}/ping => ${ping.raw}`);

  const list1 = await trpcQuery("listPostsJson");
  parts.push(`HTTP GET ${TRPC_URL}/listPostsJson => ${list1.raw}`);

  const created = await trpcMutate("createPost", {
    title: "mcp-proof",
    content: "hello",
  });
  parts.push(`HTTP POST ${TRPC_URL}/createPost => ${created.raw}`);
  const newId = created.data;
  if (typeof newId !== "string" || !newId) fail("Lane B createPost id", created);

  const list2 = await trpcQuery("listPostsJson");
  parts.push(`HTTP GET ${TRPC_URL}/listPostsJson => ${list2.raw}`);
  const posts =
    typeof list2.data === "string" ? JSON.parse(list2.data) : list2.data;
  if (!Array.isArray(posts) || !posts.some((p) => p.id === newId)) {
    fail("Lane B list missing post", posts);
  }

  const answer = `new_id=${newId}; count=${posts.length}`;
  parts.push(`FINAL: ${answer}`);

  const surface = sumParts(parts);
  return {
    lane: "B",
    label: "tRPC HTTP exploration",
    success: true,
    toolCalls: 0,
    httpRoundTrips: 4,
    estimatedAgentTurns: 4,
    newId,
    count: posts.length,
    tokens: surface.tokens,
    chars: surface.chars,
    confidence: "measured",
    tokenizer: "chars/4",
    transcriptSha256: createHash("sha256").update(surface.joined).digest("hex"),
  };
}

async function main() {
  console.log(`MCP_URL=${MCP_URL}`);
  console.log(`TRPC_URL=${TRPC_URL}`);
  const a = await laneA();
  const b = await laneB();
  const ratio =
    b.tokens > 0 ? Number((b.tokens / a.tokens).toFixed(2)) : null;
  const out = {
    when: new Date().toISOString(),
    fixedTask: FIXED_TASK,
    model: "scripted-harness (no LLM)",
    tokenizer: "chars/4 estimate on UTF-8 transcript+discovery surface",
    confidence: "measured",
    lanes: { A: a, B: b },
    comparison: {
      tokenRatio_B_over_A: ratio,
      aFewerTokens: a.tokens < b.tokens,
      aFewerOrEqualTurns: a.estimatedAgentTurns <= b.estimatedAgentTurns,
    },
  };
  console.log(JSON.stringify(out, null, 2));
  if (!out.comparison.aFewerTokens && !out.comparison.aFewerOrEqualTurns) {
    console.error(
      "NOTE: Lane A did not beat Lane B on tokens or turns — still publish raw numbers.",
    );
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
