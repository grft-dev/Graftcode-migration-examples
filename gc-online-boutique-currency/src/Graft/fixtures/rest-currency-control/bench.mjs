#!/usr/bin/env node
/**
 * REST control microbench — POST /convert USD→EUR 100.
 * Uses raw http (blocking-style await) for fair localhost A/B.
 */
import fs from "node:fs";
import path from "node:path";
import http from "node:http";
import { fileURLToPath } from "node:url";
import { performance } from "node:perf_hooks";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.REST_PORT || 7002);
const concurrency = Number(process.argv[2] || 1);
const iterations = Number(process.argv[3] || 200);
const warmup = Number(process.argv[4] || 20);

function convertOnce() {
  const body = JSON.stringify({
    fromCode: "USD",
    toCode: "EUR",
    units: 100,
    nanos: 0,
  });
  return new Promise((resolve, reject) => {
    const req = http.request(
      {
        host: "127.0.0.1",
        port: PORT,
        path: "/convert",
        method: "POST",
        headers: {
          "content-type": "application/json",
          "content-length": Buffer.byteLength(body),
        },
      },
      (res) => {
        let data = "";
        res.on("data", (c) => (data += c));
        res.on("end", () => {
          if (res.statusCode !== 200) reject(new Error(data));
          else resolve(data);
        });
      }
    );
    req.on("error", reject);
    req.write(body);
    req.end();
  });
}

function percentile(sorted, p) {
  if (!sorted.length) return NaN;
  const idx = Math.min(
    sorted.length - 1,
    Math.max(0, Math.ceil((p / 100) * sorted.length) - 1)
  );
  return sorted[idx];
}

for (let i = 0; i < warmup; i++) await convertOnce();
const samples = [];
const wall0 = performance.now();
if (concurrency <= 1) {
  for (let i = 0; i < iterations; i++) {
    const t0 = performance.now();
    await convertOnce();
    samples.push(performance.now() - t0);
  }
} else {
  let remaining = iterations;
  await Promise.all(
    Array.from({ length: concurrency }, async () => {
      while (true) {
        if (--remaining < 0) break;
        const t0 = performance.now();
        await convertOnce();
        samples.push(performance.now() - t0);
      }
    })
  );
}
const wallMs = performance.now() - wall0;
samples.sort((a, b) => a - b);
const payload = {
  when: new Date().toISOString(),
  lane: "rest-control",
  op: "POST /convert USD→EUR 100",
  concurrency,
  iterations: samples.length,
  warmup,
  wallMs,
  p50Ms: percentile(samples, 50),
  p90Ms: percentile(samples, 90),
  p99Ms: percentile(samples, 99),
  minMs: samples[0],
  maxMs: samples[samples.length - 1],
  target: `http://127.0.0.1:${PORT}/convert`,
};
const out =
  process.env.BENCH_OUT ||
  path.resolve(__dirname, "../../../../benchmarks/results/rest-c" + concurrency + ".json");
fs.mkdirSync(path.dirname(out), { recursive: true });
fs.writeFileSync(out, JSON.stringify(payload, null, 2));
console.log(JSON.stringify(payload, null, 2));
console.log(`Wrote ${out}`);
process.exit(0);
