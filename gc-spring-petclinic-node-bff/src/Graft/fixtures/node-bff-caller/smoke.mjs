#!/usr/bin/env node
/**
 * Smoke: Node BFF edge → Java customers Receiver via Graft.
 * Usage: node smoke.mjs [remote|inmemory] [ownerId]
 *
 * Install the Graft first (Vision / gg stdout), e.g.:
 *   npm install --registry https://grft.dev/<id>__graftcode @graft/maven-…@1.0.0
 *
 * inmemory (cross-runtime Java JAR) also needs Hypertube activation:
 *   export HYPERTUBE_KEY=…   # docs quick-start sample SDK key — NOT Portal Project Key
 * First successful activate writes ./hypertube.lic (gitignored).
 *
 * long→JS: getDemoEpochMillisString returns a string; do not coerce with Number().
 */
import path from "node:path";
import fs from "node:fs";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const mode = (process.argv[2] || "remote").toLowerCase();
const ownerId = Number(process.argv[3] || 1);
const jarPath =
  process.env.GRAFT_MODULE_PATH ||
  path.resolve(
    __dirname,
    "../../customers-receiver/target/customers-receiver-1.0.0.jar"
  );

function resolveGraftPackageName() {
  if (process.env.GRAFT_NPM_PACKAGE) return process.env.GRAFT_NPM_PACKAGE;
  const graftDir = path.join(__dirname, "node_modules", "@graft");
  if (fs.existsSync(graftDir)) {
    const kids = fs
      .readdirSync(graftDir)
      .filter(
        (n) =>
          n.toLowerCase().includes("customers") ||
          n.toLowerCase().includes("customers-receiver")
      );
    if (kids.length === 1) return `@graft/${kids[0]}`;
    if (kids.length > 1) {
      throw new Error(
        `Multiple @graft customers packages: ${kids.join(", ")}. Set GRAFT_NPM_PACKAGE.`
      );
    }
  }
  throw new Error(
    "No Graft package installed. Run the npm install line from gg/Vision, or set GRAFT_NPM_PACKAGE."
  );
}

function resolveFacade(graft) {
  const keys = Object.keys(graft).filter((k) => /Customer/i.test(k));
  if (graft.CustomersReceiverFacade) return graft.CustomersReceiverFacade;
  if (keys.length === 1) return graft[keys[0]];
  throw new Error(
    `Could not find CustomersReceiverFacade export. Keys: ${Object.keys(graft).join(", ")}`
  );
}

const pkgName = resolveGraftPackageName();
const graft = await import(pkgName);
const { GraftConfig } = graft;
const CustomersReceiverFacade = resolveFacade(graft);

function configure(m) {
  if (m === "remote") {
    GraftConfig.host = process.env.GRAFT_HOST || "ws://127.0.0.1:9080/ws";
    GraftConfig.module =
      process.env.GRAFT_MODULE_ID ||
      "org.springframework.samples.petclinic.graft.customers-receiver";
    GraftConfig.stateless = true;
  } else if (m === "inmemory" || m === "in-memory") {
    GraftConfig.host = "inmemory";
    GraftConfig.module = jarPath;
    GraftConfig.stateless = true;
  } else {
    throw new Error(`Unknown mode: ${m} (use remote|inmemory)`);
  }
}

async function main() {
  configure(mode);
  console.log(`MODE=${mode}`);
  console.log(`PKG=${pkgName}`);
  console.log(`Ping => ${await CustomersReceiverFacade.ping()}`);

  const ownerJson = await CustomersReceiverFacade.getOwnerJson(ownerId);
  console.log(`getOwnerJson => ${ownerJson}`);
  if (!ownerJson) {
    console.error("SMOKE FAIL: empty owner json");
    process.exit(1);
  }
  const parsed = JSON.parse(ownerJson);
  if (parsed.id !== ownerId || !parsed.firstName) {
    console.error("SMOKE FAIL: owner json shape");
    process.exit(1);
  }

  const petIds = await CustomersReceiverFacade.getPetIdsCsv(ownerId);
  console.log(`getPetIdsCsv => ${petIds}`);
  if (!String(petIds).length) {
    console.error("SMOKE FAIL: empty pet ids");
    process.exit(1);
  }

  const petOk = await CustomersReceiverFacade.petExists(1);
  console.log(`petExists(1) => ${petOk}`);
  if (!petOk) {
    console.error("SMOKE FAIL: petExists");
    process.exit(1);
  }

  const epoch = await CustomersReceiverFacade.getDemoEpochMillisString();
  console.log(`getDemoEpochMillisString => ${epoch} (typeof=${typeof epoch})`);
  if (typeof epoch !== "string" || !/^\d+$/.test(epoch)) {
    console.error("SMOKE FAIL: epoch must be digit string (long→JS safe path)");
    process.exit(1);
  }
  // Document hazard: Number(epoch) can lose precision for large longs; keep as string.
  if (Number(epoch) > Number.MAX_SAFE_INTEGER) {
    console.log(
      "NOTE: epoch > Number.MAX_SAFE_INTEGER — keep as string (long→JS hazard)"
    );
  }

  console.log("SMOKE OK");
  process.exit(0);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
