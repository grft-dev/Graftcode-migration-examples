#!/usr/bin/env node
/**
 * Scripted token / exploration harness — Lane A (Graft MCP) vs Lane B (REST/OpenAPI).
 *
 * Fixed task (same wording for every lane):
 *   Using available tools only: list items, then create an item titled `mcp-proof`
 *   with description `hello`, then list again and report the new id and count.
 *
 * Primary metric: estimated context tokens an agent must absorb to finish the
 * task (task prompt + discovery artifact + tool/HTTP transcripts). Tokenizer:
 * rough GPT-style estimate (ceil(chars/4)) labeled confidence=rough — no
 * provider usage API in this environment.
 *
 * Env:
 *   MCP_URL     default http://127.0.0.1:9081/mcp
 *   REST_BASE   default http://127.0.0.1:8090
 *   OUT_JSON    optional path to write results JSON
 */
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const MCP_URL = (process.env.MCP_URL || "http://127.0.0.1:9081/mcp").replace(/\/$/, "");
const REST_BASE = (process.env.REST_BASE || "http://127.0.0.1:8090").replace(/\/$/, "");
const PROTO = process.env.MCP_PROTO || "2025-06-18";
const FIXED_TASK =
  "Using available tools only: list items, then create an item titled `mcp-proof` with description `hello`, then list again and report the new id and count.";
const HERE = dirname(fileURLToPath(import.meta.url));
const SHOWCASE_ROOT = join(HERE, "..", "..", "..");

function estTokens(text) {
  const s = typeof text === "string" ? text : JSON.stringify(text);
  return Math.ceil(s.length / 4);
}

async function mcpRpc(sessionId, body) {
  const headers = {
    "content-type": "application/json",
    accept: "application/json, text/event-stream",
    "mcp-protocol-version": PROTO,
  };
  if (sessionId) headers["mcp-session-id"] = sessionId;
  const res = await fetch(MCP_URL, {
    method: "POST",
    headers,
    body: JSON.stringify(body),
  });
  const next = res.headers.get("mcp-session-id") || sessionId;
  const text = await res.text();
  const json = text ? JSON.parse(text) : null;
  if (json?.error) throw new Error(JSON.stringify(json.error));
  return { sessionId: next, json, raw: text, status: res.status };
}

function peelValue(value) {
  let v = value;
  for (let i = 0; i < 2; i++) {
    if (typeof v === "string") {
      try {
        v = JSON.parse(v);
      } catch {
        break;
      }
    }
  }
  return v;
}

async function laneA() {
  const started = Date.now();
  const pieces = [FIXED_TASK];
  let id = 1;
  let toolCalls = 0;

  const init = await mcpRpc(null, {
    jsonrpc: "2.0",
    id: id++,
    method: "initialize",
    params: {
      protocolVersion: PROTO,
      capabilities: {},
      clientInfo: { name: "gc-fastapi-token-harness", version: "1.0.0" },
    },
  });
  pieces.push(init.raw || JSON.stringify(init.json));
  const sessionId = init.sessionId;
  await mcpRpc(sessionId, { jsonrpc: "2.0", method: "notifications/initialized" });

  const listed = await mcpRpc(sessionId, {
    jsonrpc: "2.0",
    id: id++,
    method: "tools/list",
    params: {},
  });
  pieces.push(listed.raw || JSON.stringify(listed.json));
  toolCalls += 1; // discovery

  const before = await mcpRpc(sessionId, {
    jsonrpc: "2.0",
    id: id++,
    method: "tools/call",
    params: { name: "list_items_json", arguments: {} },
  });
  pieces.push(before.raw || JSON.stringify(before.json));
  toolCalls += 1;

  const created = await mcpRpc(sessionId, {
    jsonrpc: "2.0",
    id: id++,
    method: "tools/call",
    params: {
      name: "create_item",
      arguments: { title: "mcp-proof", description: "hello" },
    },
  });
  pieces.push(created.raw || JSON.stringify(created.json));
  toolCalls += 1;
  const newId = created.json?.result?.structuredContent?.value;

  const after = await mcpRpc(sessionId, {
    jsonrpc: "2.0",
    id: id++,
    method: "tools/call",
    params: { name: "list_items_json", arguments: {} },
  });
  pieces.push(after.raw || JSON.stringify(after.json));
  toolCalls += 1;
  const afterList = peelValue(after.json?.result?.structuredContent?.value);
  const ok =
    typeof newId === "string" &&
    afterList &&
    Array.isArray(afterList.data) &&
    afterList.data.some((x) => x.id === newId);

  const discoveryTokens = estTokens(listed.raw || "");
  const transcriptTokens = pieces.reduce((n, p) => n + estTokens(p), 0);

  return {
    lane: "A_graft_mcp",
    success: !!ok,
    createdId: newId,
    afterCount: afterList?.count ?? null,
    wallMs: Date.now() - started,
    toolOrHttpRoundTrips: toolCalls,
    discoveryArtifactChars: (listed.raw || "").length,
    discoveryTokensEst: discoveryTokens,
    totalContextTokensEst: transcriptTokens,
    tokenizer: "chars/4",
    confidence: "rough",
  };
}

async function laneB() {
  const started = Date.now();
  const pieces = [FIXED_TASK];
  let roundTrips = 0;

  // Design Lane B: agent may use OpenAPI and in-repo README (no MCP).
  const readmePath = join(SHOWCASE_ROOT, "README.md");
  const readmeText = readFileSync(readmePath, "utf8");
  pieces.push(readmeText);

  const openapiRes = await fetch(`${REST_BASE}/openapi.json`);
  const openapiText = await openapiRes.text();
  pieces.push(openapiText);
  roundTrips += 1;

  const list1Res = await fetch(`${REST_BASE}/api/v1/items`);
  const list1Text = await list1Res.text();
  pieces.push(`GET /api/v1/items\n${list1Text}`);
  roundTrips += 1;
  const before = JSON.parse(list1Text);

  const createRes = await fetch(`${REST_BASE}/api/v1/items`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ title: "mcp-proof", description: "hello" }),
  });
  const createText = await createRes.text();
  pieces.push(`POST /api/v1/items\n${createText}`);
  roundTrips += 1;
  const created = JSON.parse(createText);

  const list2Res = await fetch(`${REST_BASE}/api/v1/items`);
  const list2Text = await list2Res.text();
  pieces.push(`GET /api/v1/items\n${list2Text}`);
  roundTrips += 1;
  const after = JSON.parse(list2Text);

  const ok =
    created?.id &&
    Array.isArray(after.data) &&
    after.data.some((x) => x.id === created.id && x.title === "mcp-proof");

  const discoveryChars = readmeText.length + openapiText.length;

  return {
    lane: "B_rest_openapi_readme",
    success: !!ok,
    createdId: created?.id ?? null,
    afterCount: after?.count ?? null,
    beforeCount: before?.count ?? null,
    wallMs: Date.now() - started,
    toolOrHttpRoundTrips: roundTrips,
    discoveryArtifactChars: discoveryChars,
    discoveryTokensEst: estTokens(readmeText) + estTokens(openapiText),
    openapiOnlyTokensEst: estTokens(openapiText),
    readmeTokensEst: estTokens(readmeText),
    totalContextTokensEst: pieces.reduce((n, p) => n + estTokens(p), 0),
    tokenizer: "chars/4",
    confidence: "rough",
    note: "Includes showcase README.md + control openapi.json as exploration surface (design Lane B).",
  };
}

async function main() {
  const a = await laneA();
  const b = await laneB();
  const ratio =
    a.totalContextTokensEst > 0
      ? Number((b.totalContextTokensEst / a.totalContextTokensEst).toFixed(2))
      : null;

  const out = {
    date: new Date().toISOString(),
    timezoneNote: "machine clock UTC; report Europe/Warsaw in docs",
    fixedTask: FIXED_TASK,
    mcpUrl: MCP_URL,
    restBase: REST_BASE,
    lanes: { A: a, B: b },
    comparison: {
      contextTokenRatio_B_over_A: ratio,
      discoveryTokenRatio_B_over_A:
        a.discoveryTokensEst > 0
          ? Number((b.discoveryTokensEst / a.discoveryTokensEst).toFixed(2))
          : null,
      note: "Scripted context-token estimate (prompt + discovery + transcripts), not provider billing tokens. Cursor UI estimates are a separate protocol in TOKEN-COST.md.",
    },
  };

  console.log(JSON.stringify(out, null, 2));
  if (process.env.OUT_JSON) {
    writeFileSync(process.env.OUT_JSON, JSON.stringify(out, null, 2) + "\n");
  }
  if (!a.success || !b.success) process.exit(1);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
