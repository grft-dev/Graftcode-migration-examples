#!/usr/bin/env node
/**
 * Smoke: createPost → getPostJson → listPostsJson → deletePost via Graft.
 * Usage: node smoke.mjs [remote|inmemory]
 *
 * Install the Graft first (Vision / gg stdout), e.g.:
 *   npm install --registry https://grft.dev/<id>__graftcode @graft/npm-post-receiver@1.0.0
 *
 * inmemory also needs Hypertube activation:
 *   export HYPERTUBE_KEY=…   # docs quick-start sample — NOT Portal Project Key
 * First successful activate writes ./hypertube.lic (gitignored).
 */
import path from "node:path";
import fs from "node:fs";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const mode = (process.argv[2] || "remote").toLowerCase();
const receiverJs = path.resolve(
  __dirname,
  "../../PostReceiver/PostReceiver.js"
);

function resolveGraftPackageName() {
  if (process.env.GRAFT_NPM_PACKAGE) return process.env.GRAFT_NPM_PACKAGE;
  const graftDir = path.join(__dirname, "node_modules", "@graft");
  if (fs.existsSync(graftDir)) {
    const kids = fs
      .readdirSync(graftDir)
      .filter((n) => n.includes("post-receiver") || n.includes("postreceiver"));
    if (kids.length === 1) return `@graft/${kids[0]}`;
    if (kids.length > 1) {
      throw new Error(
        `Multiple @graft post-receiver packages: ${kids.join(", ")}. Set GRAFT_NPM_PACKAGE.`
      );
    }
  }
  throw new Error(
    "No Graft package installed. Run the npm install line from gg/Vision, or set GRAFT_NPM_PACKAGE."
  );
}

const pkgName = resolveGraftPackageName();
const graft = await import(pkgName);
const { GraftConfig, PostReceiver } = graft;

function configure(m) {
  if (m === "remote") {
    GraftConfig.host = process.env.GRAFT_HOST || "ws://127.0.0.1:9080/ws";
    GraftConfig.module = process.env.GRAFT_MODULE_ID || "post-receiver";
    GraftConfig.stateless = true;
  } else if (m === "inmemory" || m === "in-memory") {
    GraftConfig.host = "inmemory";
    GraftConfig.module = process.env.GRAFT_MODULE_PATH || receiverJs;
    GraftConfig.stateless = true;
  } else {
    throw new Error(`Unknown mode: ${m} (use remote|inmemory)`);
  }
}

async function main() {
  configure(mode);
  const title = `smoke-${Date.now()}`;
  const content = "Day-4 Graft post smoke";

  console.log(`MODE=${mode}`);
  console.log(`PKG=${pkgName}`);
  console.log(`Ping => ${await PostReceiver.ping()}`);

  const id = await PostReceiver.createPost(title, content);
  console.log(`createPost => ${id}`);

  const got = await PostReceiver.getPostJson(id);
  console.log(`getPostJson => ${got}`);
  const parsed = JSON.parse(got);
  if (parsed.id !== id || parsed.title !== title) {
    console.error("SMOKE FAIL: getPostJson mismatch");
    process.exit(1);
  }

  const list = JSON.parse(await PostReceiver.listPostsJson());
  console.log(`listPostsJson count => ${list.length}`);
  if (!list.some((p) => p.id === id)) {
    console.error("SMOKE FAIL: list missing created post");
    process.exit(1);
  }

  const deleted = await PostReceiver.deletePost(id);
  console.log(`deletePost => ${deleted}`);
  const after = await PostReceiver.getPostJson(id);
  if (after !== "") {
    console.error("SMOKE FAIL: post still present after delete");
    process.exit(1);
  }

  console.log("SMOKE OK");
  process.exit(0);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
