#!/usr/bin/env node
/**
 * Smoke: create_item → get_item_json → list_items_json → delete_item via Graft.
 * Usage: node smoke.mjs [remote|inmemory]
 *
 * Install the Graft first, with the gateway running:
 *   npm run setup        # reads registry + package from gg /discover
 * (installs @graft/pypi-item-receiver_<hash>@1.0.0 from https://grft.dev/<id>__free)
 *
 * inmemory also needs Hypertube activation:
 *   export HYPERTUBE_KEY=…   # docs quick-start sample — NOT Portal Project Key
 * First successful activate writes ./hypertube.lic (gitignored).
 *
 * Python→Node inmemory: GraftConfig.module points at the ItemReceiver directory
 * (folder with pyproject.toml), not a .js path.
 */
import path from "node:path";
import fs from "node:fs";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const mode = (process.argv[2] || "remote").toLowerCase();
const receiverDir = path.resolve(__dirname, "../../ItemReceiver");

function resolveGraftPackageName() {
  if (process.env.GRAFT_NPM_PACKAGE) return process.env.GRAFT_NPM_PACKAGE;
  const graftDir = path.join(__dirname, "node_modules", "@graft");
  if (fs.existsSync(graftDir)) {
    const kids = fs
      .readdirSync(graftDir)
      .filter((n) => n.includes("item-receiver") || n.includes("itemreceiver"));
    if (kids.length === 1) return `@graft/${kids[0]}`;
    if (kids.length > 1) {
      throw new Error(
        `Multiple @graft item-receiver packages: ${kids.join(", ")}. Set GRAFT_NPM_PACKAGE.`
      );
    }
  }
  throw new Error(
    "No Graft package installed. Run the npm install line from gg/Vision, or set GRAFT_NPM_PACKAGE."
  );
}

const pkgName = resolveGraftPackageName();
const graft = await import(pkgName);
const { GraftConfig, ItemReceiver } = graft;

function configure(m) {
  if (m === "remote") {
    GraftConfig.host = process.env.GRAFT_HOST || "ws://127.0.0.1:9080/ws";
    GraftConfig.module = process.env.GRAFT_MODULE_ID || "item-receiver";
    GraftConfig.stateless = true;
  } else if (m === "inmemory" || m === "in-memory") {
    GraftConfig.host = "inmemory";
    GraftConfig.module = process.env.GRAFT_MODULE_PATH || receiverDir;
    GraftConfig.stateless = true;
  } else {
    throw new Error(`Unknown mode: ${m} (use remote|inmemory)`);
  }
}

async function main() {
  configure(mode);
  const title = `smoke-${Date.now()}`;
  const description = "Day-6 Graft item smoke";

  // Generated Node Graft camelCases Python snake_case method names.
  console.log(`MODE=${mode}`);
  console.log(`PKG=${pkgName}`);
  console.log(`Ping => ${await ItemReceiver.ping()}`);

  const id = await ItemReceiver.createItem(title, description);
  console.log(`createItem => ${id}`);

  const got = await ItemReceiver.getItemJson(id);
  console.log(`getItemJson => ${got}`);
  const parsed = JSON.parse(got);
  if (parsed.id !== id || parsed.title !== title) {
    console.error("SMOKE FAIL: getItemJson mismatch");
    process.exit(1);
  }

  const list = JSON.parse(await ItemReceiver.listItemsJson());
  console.log(`listItemsJson count => ${list.count}`);
  if (!list.data.some((p) => p.id === id)) {
    console.error("SMOKE FAIL: list missing created item");
    process.exit(1);
  }

  const updated = await ItemReceiver.updateItem(id, `${title}-u`, "updated");
  console.log(`updateItem => ${updated}`);
  const got2 = JSON.parse(await ItemReceiver.getItemJson(id));
  if (got2.title !== `${title}-u`) {
    console.error("SMOKE FAIL: update did not stick");
    process.exit(1);
  }

  const deleted = await ItemReceiver.deleteItem(id);
  console.log(`deleteItem => ${deleted}`);
  // get_item_json returns the JSON literal "null" for a missing item.
  const after = JSON.parse(await ItemReceiver.getItemJson(id));
  if (after !== null) {
    console.error("SMOKE FAIL: item still present after delete");
    process.exit(1);
  }

  console.log("SMOKE OK");
  process.exit(0);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
