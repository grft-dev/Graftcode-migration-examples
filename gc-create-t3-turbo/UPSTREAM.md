# Upstream pin

| Field | Value |
|---|---|
| Project | [t3-oss/create-t3-turbo](https://github.com/t3-oss/create-t3-turbo) |
| Commit | `8f945b7bb3bfb3ca8358d48b1ff0214079bc11ee` |
| Date fetched | 2026-12-09 (Europe/Warsaw) |
| License | MIT (see [LICENSE](./LICENSE)) |
| In-scope domain | `packages/api` **post** tRPC router (`all` / `byId` / `create` / `delete`) |
| Out of scope | Full Next.js / Expo / TanStack Start apps; Better Auth; Postgres Drizzle client; `auth` router |

Pinned reference copies live under [`upstream/`](./upstream/). Day-4 used a shared in-memory `PostStore` shaped like upstream `Post` (id, title, content, createdAt) — **not** Drizzle/`@vercel/postgres`. That additive path is **quarantined** (2026-12-16); see [MIGRATION.md](./MIGRATION.md).
