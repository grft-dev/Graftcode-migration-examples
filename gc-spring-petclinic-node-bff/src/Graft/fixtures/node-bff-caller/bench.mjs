#!/usr/bin/env node
/**
 * Fair microbench: Graft remote (Node→Java via Gateway) latency.
 * Workload: getOwnerJson + getPetIdsCsv + petExists (matches REST /bff/owners/{id} shape).
 * Usage: node bench.mjs [concurrency=1] [iterations=100]
 */
import { performance } from "node:perf_hooks";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import os from "node:os";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const concurrency = Number(process.argv[2] || 1);
const iterations = Number(process.argv[3] || (concurrency === 1 ? 100 : 80));
const warmup = Number(process.env.BENCH_WARMUP || 15);
const ownerId = Number(process.env.BENCH_OWNER_ID || 1);

function resolveGraftPackageName() {
  if (process.env.GRAFT_NPM_PACKAGE) return process.env.GRAFT_NPM_PACKAGE;
  const graftDir = path.join(__dirname, "node_modules", "@graft");
  const kids = fs.existsSync(graftDir)
    ? fs
        .readdirSync(graftDir)
        .filter((n) => n.toLowerCase().includes("customers"))
    : [];
  if (kids.length !== 1) {
    throw new Error("Install Graft package or set GRAFT_NPM_PACKAGE");
  }
  return `@graft/${kids[0]}`;
}

const graft = await import(resolveGraftPackageName());
const { GraftConfig } = graft;
const CustomersReceiverFacade =
  graft.CustomersReceiverFacade ||
  graft[Object.keys(graft).find((k) => /Customer/i.test(k))];

GraftConfig.host = process.env.GRAFT_HOST || "ws://127.0.0.1:9080/ws";
GraftConfig.module =
  process.env.GRAFT_MODULE_ID ||
  "org.springframework.samples.petclinic.graft.customers-receiver";
GraftConfig.stateless = true;

function percentile(sorted, p) {
  if (!sorted.length) return null;
  const idx = Math.min(
    sorted.length - 1,
    Math.ceil((p / 100) * sorted.length) - 1
  );
  return sorted[idx];
}

async function oneOp() {
  const t0 = performance.now();
  await CustomersReceiverFacade.getOwnerJson(ownerId);
  await CustomersReceiverFacade.getPetIdsCsv(ownerId);
  await CustomersReceiverFacade.petExists(1);
  return performance.now() - t0;
}

async function runLane() {
  for (let i = 0; i < warmup; i++) {
    await oneOp();
  }

  const samples = [];
  let errors = 0;
  const tStart = performance.now();

  if (concurrency <= 1) {
    for (let i = 0; i < iterations; i++) {
      try {
        samples.push(await oneOp());
      } catch {
        errors++;
      }
    }
  } else {
    let next = 0;
    async function worker() {
      while (true) {
        const i = next++;
        if (i >= iterations) return;
        try {
          samples.push(await oneOp());
        } catch {
          errors++;
        }
      }
    }
    await Promise.all(Array.from({ length: concurrency }, () => worker()));
  }

  const wallMs = performance.now() - tStart;
  samples.sort((a, b) => a - b);
  return {
    lane: "graft-remote",
    concurrency,
    iterations,
    warmup,
    errors,
    wallMs: Math.round(wallMs),
    p50: Number(percentile(samples, 50)?.toFixed(3)),
    p95: Number(percentile(samples, 95)?.toFixed(3)),
    p99: Number(percentile(samples, 99)?.toFixed(3)),
    mean: Number(
      (samples.reduce((a, b) => a + b, 0) / (samples.length || 1)).toFixed(3)
    ),
  };
}

const result = {
  when: new Date().toISOString(),
  machine: {
    platform: os.platform(),
    arch: os.arch(),
    cpus: os.cpus().length,
    model: os.cpus()[0]?.model,
    totalMemMb: Math.round(os.totalmem() / 1024 / 1024),
    node: process.version,
  },
  host: GraftConfig.host,
  ownerId,
  ...(await runLane()),
};

const outDir =
  process.env.BENCH_OUT_DIR ||
  path.resolve(__dirname, "../../../../benchmarks/results");
fs.mkdirSync(outDir, { recursive: true });
const outFile = path.join(outDir, `graft-remote-c${concurrency}.json`);
fs.writeFileSync(outFile, JSON.stringify(result, null, 2));
console.log(JSON.stringify(result, null, 2));
console.log(`Wrote ${outFile}`);
process.exit(0);
