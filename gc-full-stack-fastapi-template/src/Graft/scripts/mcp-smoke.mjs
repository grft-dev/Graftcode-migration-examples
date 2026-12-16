#!/usr/bin/env node
/**
 * MCP smoke against Graftcode Gateway /mcp for ItemReceiver.
 *
 * Fixed ops: list → create title=mcp-proof description=hello → list → assert id+count.
 *
 * Env:
 *   MCP_URL   default http://127.0.0.1:9081/mcp  (gg --httpPort)
 *   MCP_PROTO default 2025-06-18
 *
 * Exit 0 on success; prints one JSON summary line for proof logs.
 * Token measurement lives in token-harness.mjs — not here.
 */
const MCP_URL = (process.env.MCP_URL || "http://127.0.0.1:9081/mcp").replace(/\/$/, "");
const PROTO = process.env.MCP_PROTO || "2025-06-18";

const EXPECTED = [
  "ping",
  "list_items_json",
  "get_item_json",
  "create_item",
  "update_item",
  "delete_item",
  "count_items",
  "reset_store",
];

async function rpc(sessionId, body, { expectSession = false } = {}) {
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

  const nextSession = res.headers.get("mcp-session-id") || sessionId;
  const text = await res.text();
  let json = null;
  try {
    json = text ? JSON.parse(text) : null;
  } catch {
    throw new Error(`non-JSON MCP response ${res.status}: ${text.slice(0, 200)}`);
  }
  if (!res.ok && res.status !== 202) {
    throw new Error(`MCP HTTP ${res.status}: ${text.slice(0, 300)}`);
  }
  if (expectSession && !nextSession) {
    throw new Error("missing mcp-session-id on initialize");
  }
  if (json?.error) {
    throw new Error(`MCP error: ${JSON.stringify(json.error)}`);
  }
  return { sessionId: nextSession, json, status: res.status };
}

function parseListPayload(value) {
  const raw = typeof value === "string" ? value : JSON.stringify(value);
  // Gateway may wrap JSON string values; peel one layer if needed.
  let parsed = raw;
  if (typeof raw === "string") {
    try {
      parsed = JSON.parse(raw);
    } catch {
      parsed = raw;
    }
  }
  if (typeof parsed === "string") {
    try {
      parsed = JSON.parse(parsed);
    } catch {
      /* keep */
    }
  }
  if (!parsed || !Array.isArray(parsed.data) || typeof parsed.count !== "number") {
    throw new Error(`unexpected list payload: ${raw.slice(0, 200)}`);
  }
  return parsed;
}

async function main() {
  const started = Date.now();
  let id = 1;

  const init = await rpc(
    null,
    {
      jsonrpc: "2.0",
      id: id++,
      method: "initialize",
      params: {
        protocolVersion: PROTO,
        capabilities: {},
        clientInfo: { name: "gc-fastapi-mcp-smoke", version: "1.0.0" },
      },
    },
    { expectSession: true },
  );
  const sessionId = init.sessionId;

  await rpc(sessionId, {
    jsonrpc: "2.0",
    method: "notifications/initialized",
  });

  const listed = await rpc(sessionId, {
    jsonrpc: "2.0",
    id: id++,
    method: "tools/list",
    params: {},
  });
  const tools = listed.json?.result?.tools || [];
  const names = tools.map((t) => t.name);
  for (const want of EXPECTED) {
    if (!names.includes(want)) {
      throw new Error(`tools/list missing ${want}; got ${names.join(",")}`);
    }
  }

  const beforeCall = await rpc(sessionId, {
    jsonrpc: "2.0",
    id: id++,
    method: "tools/call",
    params: { name: "list_items_json", arguments: {} },
  });
  const before = parseListPayload(beforeCall.json?.result?.structuredContent?.value);

  const createdCall = await rpc(sessionId, {
    jsonrpc: "2.0",
    id: id++,
    method: "tools/call",
    params: {
      name: "create_item",
      arguments: { title: "mcp-proof", description: "hello" },
    },
  });
  const newId = createdCall.json?.result?.structuredContent?.value;
  if (typeof newId !== "string" || !newId) {
    throw new Error(`create_item returned unexpected: ${JSON.stringify(createdCall.json)}`);
  }

  const afterCall = await rpc(sessionId, {
    jsonrpc: "2.0",
    id: id++,
    method: "tools/call",
    params: { name: "list_items_json", arguments: {} },
  });
  const after = parseListPayload(afterCall.json?.result?.structuredContent?.value);

  if (!after.data.some((x) => x.id === newId && x.title === "mcp-proof")) {
    throw new Error(`list after create missing id=${newId}`);
  }
  if (after.count !== before.count + 1) {
    throw new Error(`count expected ${before.count + 1}, got ${after.count}`);
  }

  const summary = {
    ok: true,
    mcpUrl: MCP_URL,
    tools: names,
    beforeCount: before.count,
    createdId: newId,
    afterCount: after.count,
    wallMs: Date.now() - started,
    note: "no --mcpBaseClass; --types/--methods filters apply to /mcp",
  };
  console.log(JSON.stringify(summary));
  console.log("MCP SMOKE OK");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
