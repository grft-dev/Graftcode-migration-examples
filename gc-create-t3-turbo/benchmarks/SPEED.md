# Speed / proof pack — gc-create-t3-turbo (Day-4)

**When:** 2026-12-09 Europe/Warsaw  
**Machine:** linux x64 · 4× Intel Xeon · 16004 MB · Node.js v22.23.5 · Graftcode Gateway `gg` 1.5.2  
**Workload:** one op cycle = `createPost` + `getPostJson` + `listPostsJson` + `deletePost` on shared in-memory `PostStore` (no Postgres)  
**Warm-up:** 15 discarded iterations  
**Fairness:** same store, same machine, same op cycle; Graft = WebSocket (or inmemory); tRPC control = HTTP `@trpc/client` `httpBatchLink` on loopback

## Headline ratios (marketing-friendly)

Prefer multiples when the baseline is slower; raw ms stay in the tables.

| Lane pair (c=1 p50) | Ratio |
|---|---|
| Graft **remote** vs tRPC HTTP | Graft ~**15× as fast** (9.76 / 0.652) |
| Graft **remote** vs tRPC HTTP (c=4 p50) | Graft ~**4.6× as fast** (10.08 / 2.186) |

Do **not** generalize beyond this microbench (loopback, no auth, in-memory store, WS vs HTTP).

## Latency (raw)

| Lane | c | n | errors | p50 (ms) | p95 (ms) | p99 (ms) | mean (ms) |
|---|---:|---:|---:|---:|---:|---:|---:|
| Graft remote | 1 | 100 | 0 | **0.652** | 1.606 | 2.373 | 0.836 |
| Graft remote | 4 | 80 | 0 | **2.186** | 3.255 | 5.898 | 2.386 |
| Graft inmemory | 1 | 100 | 0 | **0.143** | 0.290 | 0.411 | 0.174 |
| tRPC HTTP | 1 | 100 | 0 | **9.760** | 10.428 | 11.035 | 9.610 |
| tRPC HTTP | 4 | 80 | 0 | **10.080** | 10.789 | 11.297 | 10.000 |

Raw JSON: [`results/`](./results/) · copies under [`graftcode/`](./graftcode/) and [`baseline/`](./baseline/).

## Topology flip (timed)

| Flip | Wall | Files | LOC |
|---|---|---:|---:|
| inmemory → remote | **0.095 s** | 0 | 0 |
| remote → inmemory | **0.081 s** | 0 | 0 |
| Gateway host `:9080` → `:9180` | **0.105 s** | 0 | 0 |
| tRPC config-only equivalent | **N/A** (needs new host + client URL / AppHost) | — | — |

Source: [`graftcode/topology-flip.json`](./graftcode/topology-flip.json)

## Reproduce

```bash
# Terminal A — Gateway
export GRAFTCODE_PROJECT_KEY=…   # from Project secrets, not committed
./src/Graft/scripts/run-gg-post.sh

# Terminal B — Graft caller
cd src/Graft/fixtures/graft-post-caller
npm i
npm install --registry https://grft.dev/<project>__graftcode @graft/npm-post-receiver_<hash>@1.0.0
# inmemory: export HYPERTUBE_KEY from docs quick-start sample
node smoke.mjs remote
node smoke.mjs inmemory
node bench.mjs remote 1 100
node flip.mjs

# Terminal C — tRPC control
cd src/Graft/fixtures/trpc-post-control
npm i && node server.mjs
# other shell:
node client-smoke.mjs && node bench.mjs 1 100
```
