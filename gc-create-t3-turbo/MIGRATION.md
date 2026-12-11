# Migration notes — gc-create-t3-turbo (Day-4)

## Fit disclosure

| Question | Answer |
|---|---|
| Package-install callers? | **Yes** — npm Graft `@graft/npm-post-receiver_*` |
| Public anonymous HTTP retained? | **N/A for this surgical path** — Next.js/Expo edge not migrated; browser clients stay on tRPC/HTTP |
| Streaming? | **No** — unary only |
| Language pair | **Node.js → Node.js** (Receiver → Caller) |
| Auth? | Upstream `create`/`delete` are `protectedProcedure`; showcase lanes are **unauthenticated** for fair A/B (document this) |
| DB? | Upstream uses Drizzle/Postgres; proof pack uses **shared in-memory PostStore** shaped like `Post` |

## What changed

Replaced one tRPC **post** router domain with a Graftcode Node Receiver:

| Piece | Path |
|---|---|
| Domain store (shared) | `src/Graft/domain/PostStore.js` |
| Receiver façade | `src/Graft/PostReceiver/PostReceiver.js` |
| Gateway host script | `src/Graft/scripts/run-gg-post.sh` |
| Graft Caller fixtures | `src/Graft/fixtures/graft-post-caller/` |
| tRPC control (fair A/B) | `src/Graft/fixtures/trpc-post-control/` |

Portable Graft surface (collections forbidden on public API):

- `ping()`, `listPostsJson()`, `getPostJson(id)`, `createPost(title, content)`, `deletePost(id)`, `countPosts()`, `resetStore()`

## Dual-path honesty

- Graft path is **additive**. Upstream `post.ts` is retained under `upstream/` for reference; we did **not** delete tRPC from a full monorepo checkout.
- tRPC control reuses the **same** `PostStore` so latency compares glue/transport, not different business logic.

## Topology flip

| Flip | Wall | Files / LOC |
|---|---|---|
| Graft inmemory → remote | **0.095 s** | **0 / 0** |
| Graft remote → inmemory | **0.081 s** | **0 / 0** |
| Graft Gateway host `:9080` → `:9180` | **0.105 s** | **0 / 0** |
| tRPC config-only in-process↔remote | **N/A — requires code change** | New HTTP host process, client `url` / AppHost wiring, deploy of separate service |

## Scenario metrics picked (vs-tRPC audience)

1. Timed topology flip + files  
2. Fair same-TS latency A/B (Graft remote vs tRPC HTTP)  
3. DX / package-install parity (npm Graft)  
4. Glue inventory (additive façade LOC; no “less total LOC” claim)

## Secrets

- Project Key / registry / docs-sample `HYPERTUBE_KEY` from Project store only — **never committed**
- `hypertube.lic` gitignored after first inmemory activate
