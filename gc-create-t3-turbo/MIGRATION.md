# Migration notes — QUARANTINED (not an in-place conversion)

> **Status (2026-12-16):** Boss quality reset. This folder is **not** a completed true in-place Graftcode migration. Day-4 shipped an **additive** `src/Graft/` path + fixture callers + in-memory store + `*Json` APIs. Rebuild aborted: real post callers are Next/Expo browser tRPC hooks; `packages/api` is a tRPC library (not a host); persistence is Vercel Postgres; upstream has **zero** post tests to convert. Gap filed for Michał.

## What exists today (honest)

- **Additive Receiver:** `src/Graft/PostReceiver/` + `domain/PostStore.js` (in-memory — **not** Drizzle/Postgres).
- **Fixture callers / control:** `src/Graft/fixtures/graft-post-caller/`, `trpc-post-control/`, `handrolled-mcp-post/` — **not** converted Next/Expo call sites.
- **Thin MCP config:** `.cursor/mcp.json` (url-only) — OK as config; does **not** make this a migration.
- **Unchanged production path:** upstream post router is a thin pin under `upstream/`; real apps were never vendored/converted.

## Why rebuild stopped

Boss principles (no architecture change; replace tRPC in original packages; real callers/tests; **net LOC negative**; prefer upstream persistence; DTOs not `*Json`; no invented fixtures) cannot be met here without product guidance:

1. Real call sites are **`"use client"` + `useTRPC`** in Next/Expo — not an in-tree Node package caller like Boutique `client.js`.
2. Keeping full turbo working requires inventing how apps consume Graft while auth stays on tRPC (dual-path / positive LOC) **or** rewriting the UI (architecture change).
3. Persistence is **`@vercel/postgres`** — not portable Redis/JSON; in-memory repeats Day-4 failure vs Boutique bars.
4. **No existing post tests** to convert.

## Out of scope until Michał decides

- Claiming “in-place migration” or “tRPC post domain converted in original packages.”
- Marketing ~15× SPEED from Day-4 additive microbench as a migration proof.
- Pretending fixture callers are Next/Expo product paths.

## Day-4 technical residue (do not oversell)

| Area | Path |
|---|---|
| Receiver + store | `src/Graft/PostReceiver/`, `src/Graft/domain/PostStore.js` |
| Fixture callers / tRPC control | `src/Graft/fixtures/` |
| MCP config | `.cursor/mcp.json` |
| Speed (additive microbench) | `benchmarks/SPEED.md` |
| MCP proof (additive) | `benchmarks/MCP-PROOF.md` |

## Secrets

Never commit `GRAFTCODE_PROJECT_KEY` / `HYPERTUBE_KEY` / `hypertube.lic`.
