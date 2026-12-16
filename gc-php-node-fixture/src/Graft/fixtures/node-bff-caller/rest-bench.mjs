#!/usr/bin/env node
/**
 * REST control microbench — same domain ops as Graft bench via /bff/quote.
 *
 * Fair-lane note (Day-3/6/8): Node `http.request` / `fetch` ~44 ms localhost
 * artifact. This lane uses raw `net.Socket` (Connection: close) for A/B.
 *
 * Usage: node rest-bench.mjs [concurrency=1] [iterations=100]
 * Env: REST_HOST=127.0.0.1 REST_PORT=7070
 */
import net from "node:net";
import { performance } from "node:perf_hooks";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import os from "node:os";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const host = process.env.REST_HOST || "127.0.0.1";
const port = Number(process.env.REST_PORT || 7070);
const concurrency = Number(process.argv[2] || 1);
const iterations = Number(process.argv[3] || (concurrency === 1 ? 100 : 80));
const warmup = Number(process.env.BENCH_WARMUP || 15);
const sku = process.env.BENCH_SKU || "widget-a";
const qty = Number(process.env.BENCH_QTY || 2);

function percentile(sorted, p) {
  if (!sorted.length) return null;
  const idx = Math.min(
    sorted.length - 1,
    Math.ceil((p / 100) * sorted.length) - 1
  );
  return sorted[idx];
}

function getQuote() {
  return new Promise((resolve, reject) => {
    const pathAndQuery = `/bff/quote?sku=${encodeURIComponent(sku)}&qty=${qty}`;
    const sock = net.connect({ host, port }, () => {
      sock.write(
        `GET ${pathAndQuery} HTTP/1.1\r\nHost: ${host}\r\nConnection: close\r\n\r\n`
      );
    });
    const chunks = [];
    sock.on("data", (d) => chunks.push(d));
    sock.on("end", () => {
      const raw = Buffer.concat(chunks).toString("utf8");
      const sep = raw.indexOf("\r\n\r\n");
      const head = sep >= 0 ? raw.slice(0, sep) : raw;
      const status = Number(head.split(" ")[1] || "0");
      if (status >= 400) reject(new Error(`HTTP ${status}`));
      else resolve(raw);
    });
    sock.on("error", reject);
  });
}

async function oneOp() {
  const t0 = performance.now();
  await getQuote();
  return performance.now() - t0;
}

async function runLane() {
  for (let i = 0; i < warmup; i++) await oneOp();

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
    lane: "rest-http-raw-socket",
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
  base: `http://${host}:${port}`,
  sku,
  qty,
  note: "Node net.Socket raw HTTP/1.1 (Connection: close) → PHP built-in server over same CatalogQuoteReceiver. http.request/fetch ~44ms localhost artifact disclosed — not used for fair lane.",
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
