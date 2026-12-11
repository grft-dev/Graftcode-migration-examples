#!/usr/bin/env node
/**
 * REST control microbench — same op cycle as Graft bench (create→get→list→delete).
 * Usage: node bench.mjs [concurrency=1] [iterations=100]
 * Env: REST_BASE=http://127.0.0.1:8090
 */
import { performance } from "node:perf_hooks";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import os from "node:os";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const base = (process.env.REST_BASE || "http://127.0.0.1:8090").replace(/\/$/, "");
const concurrency = Number(process.argv[2] || 1);
const iterations = Number(process.argv[3] || (concurrency === 1 ? 100 : 80));
const warmup = Number(process.env.BENCH_WARMUP || 15);

function percentile(sorted, p) {
  if (!sorted.length) return null;
  const idx = Math.min(
    sorted.length - 1,
    Math.ceil((p / 100) * sorted.length) - 1
  );
  return sorted[idx];
}

async function oneOp(tag) {
  const t0 = performance.now();
  const created = await fetch(`${base}/api/v1/items`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ title: `bench-${tag}`, description: "body" }),
  });
  const item = await created.json();
  await fetch(`${base}/api/v1/items/${item.id}`);
  await fetch(`${base}/api/v1/items`);
  await fetch(`${base}/api/v1/items/${item.id}`, { method: "DELETE" });
  return performance.now() - t0;
}

async function runLane() {
  for (let i = 0; i < warmup; i++) await oneOp(`warm-${i}`);

  const samples = [];
  let errors = 0;
  const tStart = performance.now();

  if (concurrency <= 1) {
    for (let i = 0; i < iterations; i++) {
      try {
        samples.push(await oneOp(String(i)));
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
          samples.push(await oneOp(`c${concurrency}-${i}`));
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
    lane: "rest-http",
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
  base,
  ...(await runLane()),
};

const outDir =
  process.env.BENCH_OUT_DIR ||
  path.resolve(__dirname, "../../../../benchmarks/results");
fs.mkdirSync(outDir, { recursive: true });
const outFile = path.join(outDir, `rest-http-c${concurrency}.json`);
fs.writeFileSync(outFile, JSON.stringify(result, null, 2));
console.log(JSON.stringify(result, null, 2));
console.log(`Wrote ${outFile}`);
process.exit(0);
