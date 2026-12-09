#!/usr/bin/env node
/**
 * Smoke: AddItem → GetCartJson → GetItemCount → EmptyCart via Graft.
 * Usage: node smoke.mjs [remote|inmemory]
 *
 * Install the Graft first (Vision / gg stdout), e.g.:
 *   npm install --registry https://grft.dev/<id>__graftcode @graft/nuget-onlineboutique.graft.cartreceiver_<hash>@1.0.0
 * Optional: GRAFT_NPM_PACKAGE=@graft/...
 *
 * inmemory (cross-runtime .NET DLL) also needs Hypertube activation:
 *   export HYPERTUBE_KEY=…   # docs quick-start sample SDK key — NOT Portal Project Key
 * First successful activate writes ./hypertube.lic (gitignored); reuse that file later.
 * Docs: https://docs.graftcode.com/troubleshooting/in-memory-hypertube-exceptions
 */
import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath, pathToFileURL } from "node:url";
import fs from "node:fs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const require = createRequire(import.meta.url);

const mode = (process.argv[2] || "remote").toLowerCase();
const moduleId =
  process.env.GRAFT_MODULE_ID || "onlineboutique.graft.cartreceiver";
const publishDll =
  process.env.GRAFT_CART_PUBLISH_DLL ||
  path.resolve(
    __dirname,
    "../../CartReceiver/publish/OnlineBoutique.Graft.CartReceiver.dll"
  );

function resolveGraftPackageName() {
  if (process.env.GRAFT_NPM_PACKAGE) return process.env.GRAFT_NPM_PACKAGE;
  const graftDir = path.join(__dirname, "node_modules", "@graft");
  if (fs.existsSync(graftDir)) {
    const kids = fs.readdirSync(graftDir).filter((n) => n.includes("cartreceiver"));
    if (kids.length === 1) return `@graft/${kids[0]}`;
    if (kids.length > 1) {
      throw new Error(
        `Multiple @graft cartreceiver packages: ${kids.join(", ")}. Set GRAFT_NPM_PACKAGE.`
      );
    }
  }
  throw new Error(
    "No Graft package installed. Run the npm install line from gg/Vision, or set GRAFT_NPM_PACKAGE."
  );
}

const pkgName = resolveGraftPackageName();
const graft = await import(pkgName);
const { GraftConfig, CartReceiverFacade } = graft;

function configure(m) {
  if (m === "remote") {
    GraftConfig.host = process.env.GRAFT_HOST || "ws://127.0.0.1:9080/ws";
    GraftConfig.module = moduleId;
    GraftConfig.stateless = true;
  } else if (m === "inmemory" || m === "in-memory") {
    GraftConfig.host = "inmemory";
    GraftConfig.module = publishDll;
    GraftConfig.stateless = true;
  } else {
    throw new Error(`Unknown mode: ${m} (use remote|inmemory)`);
  }
}

async function main() {
  configure(mode);
  const userId = `smoke-${Date.now()}`;
  const productId = "OLJCESPC7Z";

  console.log(`MODE=${mode}`);
  console.log(`PKG=${pkgName}`);
  console.log(`Ping => ${await CartReceiverFacade.ping()}`);
  console.log(
    `AddItem => ${await CartReceiverFacade.addItem(userId, productId, 2)}`
  );
  const json = await CartReceiverFacade.getCartJson(userId);
  console.log(`GetCartJson => ${json}`);
  console.log(`GetItemCount => ${await CartReceiverFacade.getItemCount(userId)}`);
  console.log(`EmptyCart => ${await CartReceiverFacade.emptyCart(userId)}`);
  console.log(
    `GetItemCount(after empty) => ${await CartReceiverFacade.getItemCount(userId)}`
  );

  const parsed = JSON.parse(json);
  if (
    !parsed.items?.some((i) => i.productId === productId && i.quantity === 2)
  ) {
    console.error("SMOKE FAIL: cart JSON missing expected line");
    process.exit(1);
  }
  console.log("SMOKE OK");
  process.exit(0);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
