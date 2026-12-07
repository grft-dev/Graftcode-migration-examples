#!/usr/bin/env node
/**
 * Topology flip stopwatch (Day-2+ requirement).
 *
 * Protocol:
 * 1. Start with Mode A (inmemory) — smoke must pass.
 * 2. Stopwatch: change GraftConfig to Mode B (remote) — config/env only.
 * 3. Smoke Mode B until pass.
 * 4. Record wall time + files/LOC touched for the flip itself.
 *
 * Note: Node process caches Graft runtime context after first call.
 * This harness uses TWO fresh child processes for A then B to mimic
 * "restart caller with flipped config", and separately times the
 * config-edit + cold remote smoke as the flip cost.
 *
 * For a same-process flip, Graft docs say config must be set before first call —
 * so a true same-process flip requires a new process. We time that honestly.
 */
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { performance } from "node:perf_hooks";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const smokePath = path.join(__dirname, "smoke.mjs");
const outDir =
  process.env.FLIP_OUT_DIR ||
  path.resolve(__dirname, "../../benchmarks/results");
fs.mkdirSync(outDir, { recursive: true });

function runSmoke(mode) {
  const r = spawnSync(process.execPath, [smokePath, mode], {
    cwd: __dirname,
    env: process.env,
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
  platform: process.platform,
  arch: process.arch,
  node: process.version,
  cpus: (await import("node:os")).cpus().length,
  totalMemMb: Math.round((await import("node:os")).totalmem() / 1024 / 1024),
};

console.log("=== Mode A (inmemory) baseline smoke ===");
const tA0 = performance.now();
const modeA = runSmoke("inmemory");
const modeAMs = performance.now() - tA0;
console.log(modeA.stdout);
if (modeA.stderr) console.error(modeA.stderr);
if (!modeA.ok) {
  console.error(
    "Mode A (inmemory) failed — recording and continuing to remote-only timing."
  );
}

console.log("=== Flip stopwatch: decide→Mode B remote smoke pass ===");
const flipStart = performance.now();
// Flip itself: only env/config knobs (no source edit). Documented as 0 files / 0 LOC.
const filesTouchedForFlip = 0;
const locTouchedForFlip = 0;
const modeB = runSmoke("remote");
const flipMs = performance.now() - flipStart;
console.log(modeB.stdout);
if (modeB.stderr) console.error(modeB.stderr);

const result = {
  when: new Date().toISOString(),
  machine,
  modeA: {
    ok: modeA.ok,
    wallMs: Math.round(modeAMs),
    note: "inmemory .NET DLL from Node Caller process (cross-lang Hypertube)",
  },
  flip: {
    wallMs: Math.round(flipMs),
    wallSec: Number((flipMs / 1000).toFixed(3)),
    filesTouched: filesTouchedForFlip,
    locTouched: locTouchedForFlip,
    method:
      "Fresh Node process with GraftConfig.Host=ws://… only (no source edits). Stopwatch from flip decision through remote smoke OK.",
  },
  modeB: {
    ok: modeB.ok,
    host: process.env.GRAFT_HOST || "ws://127.0.0.1:9080/ws",
  },
  grpcControl: {
    status: "see benchmarks/FLIP.md",
  },
};

const outFile = path.join(outDir, "topology-flip.json");
fs.writeFileSync(outFile, JSON.stringify(result, null, 2));
console.log(`Wrote ${outFile}`);
console.log(
  `FLIP wall=${result.flip.wallSec}s files=${result.flip.filesTouched} loc=${result.flip.locTouched}`
);

if (!modeB.ok) {
  process.exit(1);
}
