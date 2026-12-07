#!/usr/bin/env node
/**
 * gRPC control smoke against upstream cartservice (Hipstershop.CartService).
 * Usage: node smoke.mjs [host=127.0.0.1:7070]
 */
import path from "node:path";
import { fileURLToPath } from "node:url";
import grpc from "@grpc/grpc-js";
import protoLoader from "@grpc/proto-loader";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const protoPath = path.resolve(
  __dirname,
  "../../../../upstream/cartservice/src/protos/Cart.proto"
);
const target = process.argv[2] || process.env.CART_GRPC_ADDR || "127.0.0.1:7070";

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

function promisify(fn, req) {
  return new Promise((resolve, reject) => {
    fn.call(client, req, (err, res) => (err ? reject(err) : resolve(res)));
  });
}

const userId = `grpc-smoke-${Date.now()}`;
await promisify(client.AddItem, {
  userId,
  item: { productId: "OLJCESPC7Z", quantity: 2 },
});
const cart = await promisify(client.GetCart, { userId });
console.log(`GetCart => ${JSON.stringify(cart)}`);
await promisify(client.EmptyCart, { userId });
console.log("GRPC SMOKE OK");
client.close();
process.exit(0);
