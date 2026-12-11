#!/usr/bin/env node
/**
 * Smoke against the FastAPI items REST control.
 * Usage: node client-smoke.mjs
 * Env: REST_BASE=http://127.0.0.1:8090
 */
const base = (process.env.REST_BASE || "http://127.0.0.1:8090").replace(/\/$/, "");

async function main() {
  const health = await fetch(`${base}/health`);
  if (!health.ok) throw new Error(`health ${health.status}`);

  const title = `rest-smoke-${Date.now()}`;
  const created = await fetch(`${base}/api/v1/items`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ title, description: "Day-6 REST smoke" }),
  });
  if (!created.ok) throw new Error(`create ${created.status}`);
  const item = await created.json();
  console.log(`create => ${item.id}`);

  const got = await fetch(`${base}/api/v1/items/${item.id}`);
  const body = await got.json();
  if (body.title !== title) throw new Error("get mismatch");
  console.log(`get => ${body.title}`);

  const list = await (await fetch(`${base}/api/v1/items`)).json();
  if (!list.data.some((x) => x.id === item.id)) throw new Error("list missing");
  console.log(`list count => ${list.count}`);

  const del = await fetch(`${base}/api/v1/items/${item.id}`, { method: "DELETE" });
  if (!del.ok) throw new Error(`delete ${del.status}`);
  const after = await fetch(`${base}/api/v1/items/${item.id}`);
  if (after.status !== 404) throw new Error("expected 404 after delete");

  console.log("REST SMOKE OK");
  process.exit(0);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
