#!/usr/bin/env node
/**
 * Smoke: Node BFF → PHP CatalogQuoteReceiver via Graft.
 * Usage: node smoke.mjs [remote|inmemory]
 *
 * Install the Graft first (Vision / gg stdout), e.g.:
 *   npm install --registry https://grft.dev/<id>__graftcode @graft/packagist-…@1.0.0
 *
 * inmemory (cross-runtime PHP) also needs:
 *   export HYPERTUBE_KEY=…              # docs quick-start sample — NOT Project Key
 *   export HYPERTUBE_PHP_RUNTIME_PATH=… # ZTS libphp.so (embed SAPI)
 * First successful activate writes ./hypertube.lic (gitignored).
 */
import path from "node:path";
import fs from "node:fs";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const mode = (process.argv[2] || "remote").toLowerCase();
const receiverDir = path.resolve(
  __dirname,
  "../../catalog-quote-receiver"
);

function resolveGraftPackageName() {
  if (process.env.GRAFT_NPM_PACKAGE) return process.env.GRAFT_NPM_PACKAGE;
  const graftDir = path.join(__dirname, "node_modules", "@graft");
  if (fs.existsSync(graftDir)) {
    const kids = fs
      .readdirSync(graftDir)
      .filter(
        (n) =>
          n.toLowerCase().includes("catalog-quote") ||
          n.toLowerCase().includes("catalogquote")
      );
    if (kids.length === 1) return `@graft/${kids[0]}`;
    if (kids.length > 1) {
      throw new Error(
        `Multiple @graft catalog packages: ${kids.join(", ")}. Set GRAFT_NPM_PACKAGE.`
      );
    }
  }
  throw new Error(
    "No Graft package installed. Run the npm install line from gg/Vision, or set GRAFT_NPM_PACKAGE."
  );
}

const pkgName = resolveGraftPackageName();
const graft = await import(pkgName);
const { GraftConfig, CatalogQuoteReceiver } = graft;

function configure(m) {
  if (m === "remote") {
    GraftConfig.host = process.env.GRAFT_HOST || "ws://127.0.0.1:9080/ws";
    GraftConfig.module = process.env.GRAFT_MODULE_ID || "catalog-quote-receiver";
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
  console.log(`MODE=${mode}`);
  console.log(`PKG=${pkgName}`);
  console.log(`MODULE=${GraftConfig.module}`);
  console.log(`Ping => ${await CatalogQuoteReceiver.ping()}`);

  const exists = await CatalogQuoteReceiver.itemExists("widget-a");
  console.log(`itemExists(widget-a) => ${exists}`);
  if (!exists) {
    console.error("SMOKE FAIL: itemExists");
    process.exit(1);
  }

  const price = await CatalogQuoteReceiver.getPriceCents("widget-a");
  console.log(`getPriceCents(widget-a) => ${price}`);
  if (price !== 1299) {
    console.error("SMOKE FAIL: unexpected price");
    process.exit(1);
  }

  const quote = await CatalogQuoteReceiver.getQuoteJson("widget-a", 2);
  console.log(`getQuoteJson => ${quote}`);
  const parsed = JSON.parse(quote);
  if (parsed.sku !== "widget-a" || parsed.totalCents !== 2598) {
    console.error("SMOKE FAIL: quote shape");
    process.exit(1);
  }

  const skus = await CatalogQuoteReceiver.listSkusCsv();
  console.log(`listSkusCsv => ${skus}`);
  if (!String(skus).includes("widget-a")) {
    console.error("SMOKE FAIL: skus csv");
    process.exit(1);
  }

  const wide = await CatalogQuoteReceiver.getWideCatalogIdString();
  console.log(`getWideCatalogIdString => ${wide} (typeof=${typeof wide})`);
  if (typeof wide !== "string" || !/^\d+$/.test(wide)) {
    console.error("SMOKE FAIL: wide id must be digit string");
    process.exit(1);
  }
  if (Number(wide) > Number.MAX_SAFE_INTEGER) {
    console.log(
      "NOTE: wide id > Number.MAX_SAFE_INTEGER — keep as string (numeric hazard)"
    );
  }

  console.log("SMOKE OK");
  process.exit(0);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
