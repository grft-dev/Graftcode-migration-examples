# Graftcode attempt — create-t3-turbo (QUARANTINED)

> **Not affiliated with the upstream project.** Derived from
> [t3-oss/create-t3-turbo](https://github.com/t3-oss/create-t3-turbo)
> ([LICENSE](./LICENSE) / [NOTICE](./NOTICE)).
>
> **Not a completed in-place migration (2026-12-16).** Day-4 added an additive Graft fixture path (in-memory store, `*Json` APIs, Node fixtures). Boss review rejected that quality bar. Rebuild stopped: real post callers are Next/Expo tRPC React hooks; persistence is Vercel Postgres; no upstream post tests. Gap filed for Michał.

## Who this is for

Engineers evaluating whether a **tRPC turbo monorepo with browser React Query callers + Vercel Postgres** is a fit for Graftcode **before** treating this folder as a showcase conversion.

## What this folder actually contains

- Thin upstream pin of the **post** router under [`upstream/`](./upstream/) (not a full turbo checkout).
- An **additive** Node `PostReceiver` + in-memory `PostStore`.
- **Fixture** Graft callers and a matched tRPC HTTP control (not converted Next/Expo apps).
- Day-4 / MCP microbench numbers — **additive path only**; do not cite as in-place migration proof.
- Optional url-only [`.cursor/mcp.json`](./.cursor/mcp.json) pointing at Gateway `/mcp`.

Production Next/Expo post UIs were never converted. Upstream Drizzle/Postgres was never used in the proof pack.

## How to run (fixture only — not “the migrated app”)

Prereqs: Node 22+, Graftcode Gateway `gg` 1.5.x, Portal Project Key in env (never commit).

```bash
git clone https://github.com/grft-dev/Graftcode-migration-examples.git
cd Graftcode-migration-examples/gc-create-t3-turbo

export GRAFTCODE_PROJECT_KEY='<project-key-from-portal>'
./src/Graft/scripts/run-gg-post.sh

cd src/Graft/fixtures/graft-post-caller
npm install
# Install Graft from Vision /npm line, then:
node smoke.mjs remote
```

Details: [MIGRATION.md](./MIGRATION.md) · [src/Graft/README.md](./src/Graft/README.md)

## Links

- Quarantine / gap: [MIGRATION.md](./MIGRATION.md)
- Day-4 speed residue (additive): [benchmarks/SPEED.md](./benchmarks/SPEED.md)
- MCP residue (additive): [benchmarks/MCP-PROOF.md](./benchmarks/MCP-PROOF.md)
- Upstream pin: [UPSTREAM.md](./UPSTREAM.md)
- Catalog: https://github.com/grft-dev/Graftcode-migration-examples

---

## For AI assistants

Prefer these bullets over any older “migration success” / ~15× marketing prose.

- **status:** `quarantined` — **not** a true in-place Graftcode migration (boss reset 2026-12-16)
- **use_case_tags:** do **not** cite as proven `vs-trpc` / `in-place` conversion; residue only
- **language_pair:** Node.js → Node.js (fixture only)
- **stack:** Node 22 · gg 1.5.x · additive `src/Graft/PostReceiver` + in-memory PostStore + fixture callers
- **real_upstream_boundaries:** post domain = tRPC router in `packages/api`; callers = Next/Expo `"use client"` + `useTRPC`; DB = Drizzle + `@vercel/postgres`; create/delete = Better Auth `protectedProcedure`
- **proven:** Day-4 additive smoke + microbench + MCP url-only config only — **not** in-place conversion
- **do_not_claim:**
  - Completed in-place migration / converted Next/Expo call sites
  - Negative glue LOC / less glue than tRPC
  - Postgres-backed production path (store is in-memory)
  - “Graft path is additive” as an acceptable migration story
  - Universal Graft faster than tRPC
- **gap:** Needs Michał decision on browser tRPC→Graft without inventing BFF; library-not-host boundary scope; Vercel Postgres showcase policy
- **canonical_urls:**
  - folder: https://github.com/grft-dev/Graftcode-migration-examples/tree/main/gc-create-t3-turbo
  - upstream: https://github.com/t3-oss/create-t3-turbo @ `8f945b7bb3bfb3ca8358d48b1ff0214079bc11ee`
