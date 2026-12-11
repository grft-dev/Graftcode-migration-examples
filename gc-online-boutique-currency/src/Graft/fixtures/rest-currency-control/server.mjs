#!/usr/bin/env node
/**
 * Minimal REST control for currency convert — same rates/arithmetic.
 * Config-only topology flip is N/A (needs new host / base URL).
 */
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.REST_PORT || 7002);
const rates = JSON.parse(
  fs.readFileSync(
    path.resolve(__dirname, "../grpc-currency-control/data/currency_conversion.json"),
    "utf8"
  )
);

function carry(amount) {
  const fractionSize = Math.pow(10, 9);
  amount.nanos += (amount.units % 1) * fractionSize;
  amount.units = Math.floor(amount.units) + Math.floor(amount.nanos / fractionSize);
  amount.nanos = amount.nanos % fractionSize;
  return amount;
}

function convert(fromCode, toCode, units, nanos) {
  const fromRate = rates[fromCode];
  const toRate = rates[toCode];
  if (fromRate == null || toRate == null) throw new Error("unknown currency");
  const euros = carry({
    units: units / fromRate,
    nanos: nanos / fromRate,
  });
  euros.nanos = Math.round(euros.nanos);
  const result = carry({
    units: euros.units * toRate,
    nanos: euros.nanos * toRate,
  });
  return {
    currencyCode: toCode,
    units: Math.floor(result.units),
    nanos: Math.floor(result.nanos),
  };
}

const server = http.createServer((req, res) => {
  if (req.method === "GET" && req.url === "/currencies") {
    res.writeHead(200, { "content-type": "application/json" });
    res.end(JSON.stringify(Object.keys(rates)));
    return;
  }
  if (req.method === "POST" && req.url === "/convert") {
    let body = "";
    req.on("data", (c) => (body += c));
    req.on("end", () => {
      try {
        const j = JSON.parse(body || "{}");
        const out = convert(
          j.fromCode,
          j.toCode,
          Number(j.units) || 0,
          Number(j.nanos) || 0
        );
        res.writeHead(200, { "content-type": "application/json" });
        res.end(JSON.stringify(out));
      } catch (e) {
        res.writeHead(400, { "content-type": "application/json" });
        res.end(JSON.stringify({ error: String(e.message || e) }));
      }
    });
    return;
  }
  res.writeHead(404);
  res.end();
});

server.listen(PORT, "127.0.0.1", () => {
  console.log(`REST currency control on :${PORT}`);
});
