#!/usr/bin/env node
/**
 * Fair tRPC control host for the post domain.
 * Same PostStore as Graft Receiver; HTTP + tRPC (no SuperJSON — portable JSON).
 *
 * Usage: node server.mjs
 * Listens on TRPC_PORT (default 7070).
 */
import http from "node:http";
import { createRequire } from "node:module";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { initTRPC } from "@trpc/server";
import { createHTTPHandler } from "@trpc/server/adapters/standalone";
import { z } from "zod";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const require = createRequire(import.meta.url);
const { PostStore } = require("../../domain/PostStore.js");

const t = initTRPC.create();

export const postRouter = t.router({
  ping: t.procedure.query(() => PostStore.ping()),
  listPostsJson: t.procedure.query(() => PostStore.listPostsJson()),
  getPostJson: t.procedure
    .input(z.object({ id: z.string() }))
    .query(({ input }) => PostStore.getPostJson(input.id)),
  createPost: t.procedure
    .input(z.object({ title: z.string().max(256), content: z.string().max(256) }))
    .mutation(({ input }) => PostStore.createPost(input.title, input.content)),
  deletePost: t.procedure
    .input(z.object({ id: z.string() }))
    .mutation(({ input }) => PostStore.deletePost(input.id)),
  countPosts: t.procedure.query(() => PostStore.countPosts()),
  /** Test helper — clears store then re-seeds (parity with Graft Receiver). */
  resetStore: t.procedure.mutation(() => {
    PostStore.reset();
    return true;
  }),
});

const handler = createHTTPHandler({
  router: postRouter,
  createContext: () => ({}),
});

const port = Number(process.env.TRPC_PORT || 7070);
const server = http.createServer((req, res) => {
  // tRPC standalone adapter expects path without leading host
  handler(req, res);
});

server.listen(port, "127.0.0.1", () => {
  console.log(`tRPC post control listening on http://127.0.0.1:${port}`);
  console.log(`Ready (pid=${process.pid})`);
});
