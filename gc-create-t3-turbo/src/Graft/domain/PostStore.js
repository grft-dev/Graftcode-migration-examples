/**
 * Shared in-memory Post store for Graft Receiver + tRPC control.
 * Mirrors create-t3-turbo Post shape (id, title, content, createdAt)
 * without requiring Postgres for the proof pack.
 *
 * CommonJS — Gateway loads Node Receivers via CJS interop.
 */
"use strict";

const { randomUUID } = require("node:crypto");

/** @type {Map<string, {id:string,title:string,content:string,createdAt:string}>} */
const posts = new Map();

function seedIfEmpty() {
  if (posts.size > 0) return;
  const id = "00000000-0000-4000-8000-000000000001";
  posts.set(id, {
    id,
    title: "Hello from create-t3-turbo post domain",
    content: "Seeded fixture for Graftcode Day-4 proof pack",
    createdAt: new Date().toISOString(),
  });
}

const PostStore = {
  reset() {
    posts.clear();
    seedIfEmpty();
  },

  ping() {
    return "pong";
  },

  /** @returns {string} JSON array of posts (newest first, max 10) */
  listPostsJson() {
    seedIfEmpty();
    const list = [...posts.values()]
      .sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1))
      .slice(0, 10);
    return JSON.stringify(list);
  },

  /** @param {string} id */
  getPostJson(id) {
    seedIfEmpty();
    const post = posts.get(String(id));
    return post ? JSON.stringify(post) : "";
  },

  /**
   * @param {string} title
   * @param {string} content
   * @returns {string} new post id
   */
  createPost(title, content) {
    seedIfEmpty();
    const t = String(title ?? "").slice(0, 256);
    const c = String(content ?? "").slice(0, 256);
    if (!t || !c) {
      throw new Error("title and content are required");
    }
    const id = randomUUID();
    posts.set(id, {
      id,
      title: t,
      content: c,
      createdAt: new Date().toISOString(),
    });
    return id;
  },

  /** @param {string} id @returns {boolean} */
  deletePost(id) {
    seedIfEmpty();
    return posts.delete(String(id));
  },

  countPosts() {
    seedIfEmpty();
    return posts.size;
  },
};

module.exports = { PostStore };
