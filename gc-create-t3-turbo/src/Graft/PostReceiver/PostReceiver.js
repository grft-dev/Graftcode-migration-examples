/**
 * Graftcode Node Receiver façade for the create-t3-turbo **post** tRPC domain.
 *
 * Portable public surface only (string / bool / number) — list/object results
 * are JSON strings because Graft docs reject collections on the public surface.
 *
 * CommonJS class with static methods for Gateway discovery.
 */
"use strict";

const { PostStore } = require("../domain/PostStore");

class PostReceiver {
  static ping() {
    return PostStore.ping();
  }

  static listPostsJson() {
    return PostStore.listPostsJson();
  }

  /** @param {string} id */
  static getPostJson(id) {
    return PostStore.getPostJson(id);
  }

  /**
   * @param {string} title
   * @param {string} content
   */
  static createPost(title, content) {
    return PostStore.createPost(title, content);
  }

  /** @param {string} id */
  static deletePost(id) {
    return PostStore.deletePost(id);
  }

  static countPosts() {
    return PostStore.countPosts();
  }

  /** Test helper — clears store then re-seeds. Not required for production. */
  static resetStore() {
    PostStore.reset();
    return true;
  }
}

module.exports = { PostReceiver };
