#!/usr/bin/env node
/**
 * Topology flip stopwatch (Day-10 / day-2+ requirement).
 *
 * Protocol:
 * 1. Mode A (inmemory) smoke — PHP Composer package loaded into Node Hypertube.
 * 2. Stopwatch: flip to Mode B (remote) — config/env only, 0 files.
 * 3. Optional reverse remote→inmemory.
 * 4. Optional Gateway host retarget when GRAFT_FLIP_HOST_B set.
 */
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { performance } from "node:perf_hooks";
import os from "node:os";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const smokePath = path.join(__dirname, "smoke.mjs");
const outDir =
  process.env.FLIP_OUT_DIR ||
  path.resolve(__dirname, "../../../../benchmarks/results");
fs.mkdirSync(outDir, { recursive: true });

function runSmoke(mode, envExtra = {}) {
  const r = spawnSync(process.execPath, [smokePath, mode], {
    cwd: __dirname,
    env: { ...process.env, ...envExtra },
    encoding: "utf8",
  });
  return {
    mode,
    status: r.status,
    stdout: r.stdout,
    stderr: r.stderr,
    ok: r.status === 0 && /SMOKE OK/.test(r.stdout || ""),
  };
}

const machine = {
  platform: os.platform(),
  arch: os.arch(),
  node: process.version,
  cpus: os.cpus().length,
  totalMemMb: Math.round(os.totalmem() / 1024 / 1024),
};

console.log("=== Mode A (inmemory) baseline smoke ===");
const tA0 = performance.now();
const modeA = runSmoke("inmemory");
const modeAMs = performance.now() - tA0;
console.log(modeA.stdout);
if (modeA.stderr) console.error(modeA.stderr);

console.log("=== Flip stopwatch: inmemory → remote ===");
const flipStart = performance.now();
const filesTouchedForFlip = 0;
const locTouchedForFlip = 0;
const modeB = runSmoke("remote");
const flipMs = performance.now() - flipStart;
console.log(modeB.stdout);
if (modeB.stderr) console.error(modeB.stderr);

console.log("=== Reverse flip: remote → inmemory ===");
const revStart = performance.now();
const reverse = runSmoke("inmemory");
const reverseMs = performance.now() - revStart;
console.log(reverse.stdout);
if (reverse.stderr) console.error(reverse.stderr);

let hostRetarget = null;
if (process.env.GRAFT_FLIP_HOST_B) {
  console.log("=== Gateway host retarget flip ===");
  const hrStart = performance.now();
  const hr = runSmoke("remote", {
    GRAFT_HOST: process.env.GRAFT_FLIP_HOST_B,
  });
  const hrMs = performance.now() - hrStart;
  hostRetarget = {
    wallMs: Math.round(hrMs),
    wallSec: Number((hrMs / 1000).toFixed(3)),
    from: process.env.GRAFT_HOST || "ws://127.0.0.1:9080/ws",
    to: process.env.GRAFT_FLIP_HOST_B,
    ok: hr.ok,
    filesTouched: 0,
    locTouched: 0,
  };
  console.log(hr.stdout);
  if (hr.stderr) console.error(hr.stderr);
}

const result = {
  when: new Date().toISOString(),
  machine,
  modeA: {
    ok: modeA.ok,
    wallMs: Math.round(modeAMs),
    note: "inmemory PHP Composer package from Node Caller (cross-language Hypertube + ZTS libphp.so)",
  },
  flip: {
    wallMs: Math.round(flipMs),
    wallSec: Number((flipMs / 1000).toFixed(3)),
    filesTouched: filesTouchedForFlip,
    locTouched: locTouchedForFlip,
    method:
      "Fresh Node process with GraftConfig.host=ws://… only (no source edits).",
  },
  reverse: {
    wallMs: Math.round(reverseMs),
    wallSec: Number((reverseMs / 1000).toFixed(3)),
    ok: reverse.ok,
    filesTouched: 0,
    locTouched: 0,
  },
  modeB: {
    ok: modeB.ok,
    host: process.env.GRAFT_HOST || "ws://127.0.0.1:9080/ws",
  },
  hostRetarget,
  restControl: {
    status:
      "Config-only in-process↔remote flip N/A for REST — needs new HTTP host + client base URL (see MIGRATION.md).",
  },
};

const outFile = path.join(outDir, "topology-flip.json");
fs.writeFileSync(outFile, JSON.stringify(result, null, 2));
console.log(`Wrote ${outFile}`);
console.log(
  `FLIP inmemory→remote wall=${result.flip.wallSec}s files=${result.flip.filesTouched} loc=${result.flip.locTouched}`
);

if (!modeB.ok) {
  process.exit(1);
}
if (!modeA.ok) {
  console.error("WARNING: inmemory Mode A failed — remote-only flip still recorded");
  process.exit(2);
}
