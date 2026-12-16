#!/usr/bin/env node
/**
 * MCP smoke against Graftcode Gateway `/mcp` for PostReceiver.
 *
 * Requires: `./run-gg-post.sh` already hosting (defaults GG_HTTP_PORT=9081).
 * Exit 0 on tools/list + createPost + listPostsJson success; non-zero otherwise.
 *
 * Usage:
 *   node mcp-smoke.mjs
 *   MCP_URL=http://127.0.0.1:9081/mcp node mcp-smoke.mjs
 */
import { createHash } from "node:crypto";

const MCP_URL =
  process.env.MCP_URL ||
  `http://127.0.0.1:${process.env.GG_HTTP_PORT || "9081"}/mcp`;
const PROTOCOL = process.env.MCP_PROTOCOL_VERSION || "2025-03-26";

function fail(msg, detail) {
  console.error(`MCP SMOKE FAIL: ${msg}`);
  if (detail !== undefined) {
    console.error(
      typeof detail === "string" ? detail : JSON.stringify(detail, null, 2),
    );
  }
  process.exit(1);
}

/** @param {Headers} headers */
function sessionIdFrom(headers) {
  return (
    headers.get("mcp-session-id") ||
    headers.get("Mcp-Session-Id") ||
    null
  );
}

/**
 * @param {string} sessionId
 * @param {object} body
 * @param {{ expectBody?: boolean }} [opts]
 */
async function rpc(sessionId, body, opts = {}) {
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
  const nextSession = sessionIdFrom(res.headers) || sessionId;

  if (!expectBody) {
    if (!res.ok && res.status !== 202) {
      fail(`notification HTTP ${res.status}`, text);
    }
    return { sessionId: nextSession, json: null, raw: text, status: res.status };
  }

  if (!res.ok) fail(`HTTP ${res.status}`, text);
  let json;
  try {
    json = text ? JSON.parse(text) : null;
  } catch {
    fail("non-JSON response", text);
  }
  if (json?.error) fail("JSON-RPC error", json.error);
  return { sessionId: nextSession, json, raw: text, status: res.status };
}

/** @param {unknown} result */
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

async function main() {
  console.log(`MCP_URL=${MCP_URL}`);

  let sessionId = null;
  ({ sessionId } = await rpc(null, {
    jsonrpc: "2.0",
    id: 1,
    method: "initialize",
    params: {
      protocolVersion: PROTOCOL,
      capabilities: {},
      clientInfo: { name: "gc-create-t3-turbo-mcp-smoke", version: "1.0.0" },
    },
  }));
  if (!sessionId) fail("missing Mcp-Session-Id after initialize");

  await rpc(
    sessionId,
    { jsonrpc: "2.0", method: "notifications/initialized" },
    { expectBody: false },
  );

  const listed = await rpc(sessionId, {
    jsonrpc: "2.0",
    id: 2,
    method: "tools/list",
    params: {},
  });
  const tools = listed.json?.result?.tools;
  if (!Array.isArray(tools) || tools.length === 0) {
    fail("tools/list empty", listed.json);
  }
  const names = tools.map((t) => t.name);
  for (const need of ["listPostsJson", "createPost"]) {
    if (!names.includes(need)) fail(`missing tool ${need}`, names);
  }
  console.log(`tools/list => ${names.length} tools: ${names.join(", ")}`);

  const created = await rpc(sessionId, {
    jsonrpc: "2.0",
    id: 3,
    method: "tools/call",
    params: {
      name: "createPost",
      arguments: { title: "mcp-proof", content: "hello" },
    },
  });
  const newId = toolValue(created.json?.result);
  if (typeof newId !== "string" || !newId) {
    fail("createPost did not return id", created.json);
  }
  console.log(`createPost => ${newId}`);

  const listedPosts = await rpc(sessionId, {
    jsonrpc: "2.0",
    id: 4,
    method: "tools/call",
    params: { name: "listPostsJson", arguments: {} },
  });
  const rawList = toolValue(listedPosts.json?.result);
  let posts;
  try {
    posts = typeof rawList === "string" ? JSON.parse(rawList) : rawList;
  } catch {
    fail("listPostsJson not JSON", rawList);
  }
  if (!Array.isArray(posts) || !posts.some((p) => p.id === newId)) {
    fail("listPostsJson missing created post", posts);
  }
  const hit = posts.find((p) => p.id === newId);
  if (hit.title !== "mcp-proof" || hit.content !== "hello") {
    fail("created post fields mismatch", hit);
  }

  const digest = createHash("sha256")
    .update(JSON.stringify({ names, newId, count: posts.length }))
    .digest("hex")
    .slice(0, 16);

  console.log(
    JSON.stringify({
      ok: true,
      mcpUrl: MCP_URL,
      toolCount: names.length,
      tools: names,
      createdId: newId,
      listCount: posts.length,
      digest,
    }),
  );
  console.log("MCP SMOKE OK");
  process.exit(0);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
