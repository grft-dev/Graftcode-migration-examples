#!/usr/bin/env node
/**
 * gRPC control microbench (same op shape as Graft bench: Add+Get+Empty).
 */
import path from "node:path";
import fs from "node:fs";
import os from "node:os";
import { fileURLToPath } from "node:url";
import { performance } from "node:perf_hooks";
import grpc from "@grpc/grpc-js";
import protoLoader from "@grpc/proto-loader";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const concurrency = Number(process.argv[2] || 1);
const iterations = Number(process.argv[3] || (concurrency === 1 ? 100 : 80));
const warmup = Number(process.env.BENCH_WARMUP || 15);
const target = process.env.CART_GRPC_ADDR || "127.0.0.1:7070";
const protoPath = path.resolve(
  __dirname,
  "../../../../upstream/cartservice/src/protos/Cart.proto"
);

const def = protoLoader.loadSync(protoPath, {
  keepCase: false,
  longs: String,
  enums: String,
  defaults: true,
  oneofs: true,
});
const pkg = grpc.loadPackageDefinition(def);
const client = new pkg.hipstershop.CartService(
  target,
  grpc.credentials.createInsecure()
);

function call(method, req) {
  return new Promise((resolve, reject) => {
    client[method](req, (err, res) => (err ? reject(err) : resolve(res)));
  });
}

async function oneOp(userId) {
  const t0 = performance.now();
  await call("AddItem", {
    userId,
    item: { productId: "OLJCESPC7Z", quantity: 1 },
  });
  await call("GetCart", { userId });
  await call("EmptyCart", { userId });
  return performance.now() - t0;
}

function percentile(sorted, p) {
  if (!sorted.length) return null;
  const idx = Math.min(sorted.length - 1, Math.ceil((p / 100) * sorted.length) - 1);
  return sorted[idx];
}

for (let i = 0; i < warmup; i++) await oneOp(`warm-${i}`);

const samples = [];
let errors = 0;
const tStart = performance.now();
if (concurrency <= 1) {
  for (let i = 0; i < iterations; i++) {
    try {
      samples.push(await oneOp(`bench-${i}`));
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
        samples.push(await oneOp(`bench-c${concurrency}-${i}`));
      } catch {
        errors++;
      }
    }
  }
  await Promise.all(Array.from({ length: concurrency }, () => worker()));
}
const wallMs = performance.now() - tStart;
samples.sort((a, b) => a - b);

const result = {
  when: new Date().toISOString(),
  lane: "grpc-node",
  target,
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
  machine: {
    platform: os.platform(),
    arch: os.arch(),
    cpus: os.cpus().length,
    model: os.cpus()[0]?.model,
    totalMemMb: Math.round(os.totalmem() / 1024 / 1024),
    node: process.version,
  },
};

const outDir =
  process.env.BENCH_OUT_DIR ||
  path.resolve(__dirname, "../../benchmarks/results");
fs.mkdirSync(outDir, { recursive: true });
const outFile = path.join(outDir, `grpc-node-c${concurrency}.json`);
fs.writeFileSync(outFile, JSON.stringify(result, null, 2));
console.log(JSON.stringify(result, null, 2));
client.close();
process.exit(0);
