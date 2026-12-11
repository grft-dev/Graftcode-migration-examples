#!/usr/bin/env node
/**
 * Slim gRPC CurrencyService control host — same rates/arithmetic as Graft Receiver.
 * Used for fair A/B vs Graft remote (not the full upstream OTel/profiler stack).
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import grpc from "@grpc/grpc-js";
import protoLoader from "@grpc/proto-loader";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.GRPC_PORT || 7001);
const rates = JSON.parse(
  fs.readFileSync(path.join(__dirname, "data/currency_conversion.json"), "utf8")
);

function carry(amount) {
  const fractionSize = Math.pow(10, 9);
  amount.nanos += (amount.units % 1) * fractionSize;
  amount.units = Math.floor(amount.units) + Math.floor(amount.nanos / fractionSize);
  amount.nanos = amount.nanos % fractionSize;
  return amount;
}

function getSupportedCurrencies(_call, callback) {
  callback(null, { currency_codes: Object.keys(rates) });
}

function convert(call, callback) {
  try {
    const request = call.request;
    const from = request.from;
    const fromRate = rates[from.currency_code];
    const toRate = rates[request.to_code];
    if (fromRate == null || toRate == null) {
      callback({ code: grpc.status.INVALID_ARGUMENT, message: "unknown currency" });
      return;
    }
    const euros = carry({
      units: from.units / fromRate,
      nanos: from.nanos / fromRate,
    });
    euros.nanos = Math.round(euros.nanos);
    const result = carry({
      units: euros.units * toRate,
      nanos: euros.nanos * toRate,
    });
    result.units = Math.floor(result.units);
    result.nanos = Math.floor(result.nanos);
    result.currency_code = request.to_code;
    callback(null, result);
  } catch (err) {
    callback({ code: grpc.status.INTERNAL, message: String(err) });
  }
}

const def = protoLoader.loadSync(path.join(__dirname, "proto/demo.proto"), {
  keepCase: true,
  longs: String,
  enums: String,
  defaults: true,
  oneofs: true,
});
const shop = grpc.loadPackageDefinition(def).hipstershop;
const server = new grpc.Server();
server.addService(shop.CurrencyService.service, {
  getSupportedCurrencies,
  convert,
});
server.bindAsync(
  `0.0.0.0:${PORT}`,
  grpc.ServerCredentials.createInsecure(),
  (err) => {
    if (err) {
      console.error(err);
      process.exit(1);
    }
    console.log(`gRPC CurrencyService control on :${PORT}`);
  }
);
