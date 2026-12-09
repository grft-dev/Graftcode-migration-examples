#!/usr/bin/env node
/**
 * Smoke against tRPC post control (fair baseline).
 * Usage: node client-smoke.mjs [baseUrl]
 */
import { createTRPCClient, httpBatchLink } from "@trpc/client";

const url = process.argv[2] || process.env.TRPC_URL || "http://127.0.0.1:7070";

const client = createTRPCClient({
  links: [httpBatchLink({ url })],
});

async function main() {
  console.log(`URL=${url}`);
  console.log(`Ping => ${await client.ping.query()}`);

  const title = `trpc-smoke-${Date.now()}`;
  const id = await client.createPost.mutate({ title, content: "control body" });
  console.log(`createPost => ${id}`);

  const got = JSON.parse(await client.getPostJson.query({ id }));
  console.log(`getPostJson => ${JSON.stringify(got)}`);
  if (got.id !== id || got.title !== title) {
    console.error("SMOKE FAIL: getPostJson mismatch");
    process.exit(1);
  }

  const list = JSON.parse(await client.listPostsJson.query());
  if (!list.some((p) => p.id === id)) {
    console.error("SMOKE FAIL: list missing post");
    process.exit(1);
  }

  const deleted = await client.deletePost.mutate({ id });
  console.log(`deletePost => ${deleted}`);
  const after = await client.getPostJson.query({ id });
  if (after !== "") {
    console.error("SMOKE FAIL: still present after delete");
    process.exit(1);
  }

  console.log("SMOKE OK");
  process.exit(0);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
