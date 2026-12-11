#!/usr/bin/env node
/**
 * gRPC control microbench — Convert USD→EUR 100 units, same rates as Graft.
 * Usage: node bench.mjs [concurrency] [iterations] [warmup]
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { performance } from "node:perf_hooks";
import grpc from "@grpc/grpc-js";
import protoLoader from "@grpc/proto-loader";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = process.env.GRPC_PORT || "7001";
const concurrency = Number(process.argv[2] || 1);
const iterations = Number(process.argv[3] || 200);
const warmup = Number(process.argv[4] || 20);

const def = protoLoader.loadSync(path.join(__dirname, "proto/demo.proto"), {
  keepCase: true,
  longs: String,
  enums: String,
  defaults: true,
  oneofs: true,
});
const shop = grpc.loadPackageDefinition(def).hipstershop;
const client = new shop.CurrencyService(
  `127.0.0.1:${PORT}`,
  grpc.credentials.createInsecure()
);

function convertOnce() {
  return new Promise((resolve, reject) => {
    client.convert(
      {
        from: { currency_code: "USD", units: 100, nanos: 0 },
        to_code: "EUR",
      },
      (err, res) => (err ? reject(err) : resolve(res))
    );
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
  lane: "grpc-control",
  op: "CurrencyService.Convert USD→EUR 100",
  concurrency,
  iterations: samples.length,
  warmup,
  wallMs,
  p50Ms: percentile(samples, 50),
  p90Ms: percentile(samples, 90),
  p99Ms: percentile(samples, 99),
  minMs: samples[0],
  maxMs: samples[samples.length - 1],
  target: `127.0.0.1:${PORT}`,
};
const out =
  process.env.BENCH_OUT ||
  path.resolve(__dirname, "../../../../benchmarks/results/grpc-c" + concurrency + ".json");
fs.mkdirSync(path.dirname(out), { recursive: true });
fs.writeFileSync(out, JSON.stringify(payload, null, 2));
console.log(JSON.stringify(payload, null, 2));
console.log(`Wrote ${out}`);
process.exit(0);
