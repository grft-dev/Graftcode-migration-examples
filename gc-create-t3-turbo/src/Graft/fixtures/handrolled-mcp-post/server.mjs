#!/usr/bin/env node
/**
 * Thin hand-rolled MCP (stdio JSON-RPC) wrapping the shared PostStore.
 * Control lane for MCP-PROOF simplicity LOC — not used by Graft Gateway.
 *
 * Protocol subset: initialize, notifications/initialized, tools/list, tools/call
 * for listPostsJson + createPost (+ ping for parity).
 */
import { createRequire } from "node:module";
import path from "node:path";
import readline from "node:readline";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const require = createRequire(import.meta.url);
const { PostStore } = require("../../domain/PostStore.js");

const TOOLS = [
  {
    name: "listPostsJson",
    description: "List posts as JSON string (hand-rolled MCP control)",
    inputSchema: { type: "object", properties: {} },
  },
  {
    name: "createPost",
    description: "Create a post; returns new id",
    inputSchema: {
      type: "object",
      properties: {
        title: { type: "string" },
        content: { type: "string" },
      },
      required: ["title", "content"],
    },
  },
  {
    name: "ping",
    description: "Health check",
    inputSchema: { type: "object", properties: {} },
  },
];

function send(msg) {
  process.stdout.write(`${JSON.stringify(msg)}\n`);
}

function toolResult(value) {
  const text = typeof value === "string" ? value : JSON.stringify(value);
  return {
    content: [{ type: "text", text }],
    structuredContent: { value },
  };
}

function handleCall(name, args = {}) {
  switch (name) {
    case "ping":
      return toolResult(PostStore.ping());
    case "listPostsJson":
      return toolResult(PostStore.listPostsJson());
    case "createPost":
      return toolResult(PostStore.createPost(args.title, args.content));
    default:
      throw new Error(`Unknown tool: ${name}`);
  }
}

function onMessage(msg) {
  if (!msg || typeof msg !== "object") return;

  if (msg.method === "notifications/initialized") return;

  if (msg.method === "initialize") {
    send({
      jsonrpc: "2.0",
      id: msg.id,
      result: {
        protocolVersion: "2025-03-26",
        serverInfo: { name: "handrolled-post-mcp", version: "1.0.0" },
        capabilities: { tools: {} },
      },
    });
    return;
  }

  if (msg.method === "tools/list") {
    send({
      jsonrpc: "2.0",
      id: msg.id,
      result: { tools: TOOLS },
    });
    return;
  }

  if (msg.method === "tools/call") {
    try {
      const name = msg.params?.name;
      const args = msg.params?.arguments || {};
      send({
        jsonrpc: "2.0",
        id: msg.id,
        result: handleCall(name, args),
      });
    } catch (err) {
      send({
        jsonrpc: "2.0",
        id: msg.id,
        error: { code: -32000, message: String(err?.message || err) },
      });
    }
    return;
  }

  if (msg.id !== undefined) {
    send({
      jsonrpc: "2.0",
      id: msg.id,
      error: { code: -32601, message: `Method not found: ${msg.method}` },
    });
  }
}

const rl = readline.createInterface({ input: process.stdin });
rl.on("line", (line) => {
  const trimmed = line.trim();
  if (!trimmed) return;
  try {
    onMessage(JSON.parse(trimmed));
  } catch (err) {
    console.error("parse error", err);
  }
});

console.error(
  `handrolled-mcp-post stdio ready (cwd=${__dirname}) — wrap PostStore only`,
);
