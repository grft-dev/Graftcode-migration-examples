# Upstream pin

| Field | Value |
|---|---|
| Project | [GoogleCloudPlatform/microservices-demo](https://github.com/GoogleCloudPlatform/microservices-demo) (Online Boutique) |
| Commit | `c7cb6d5bfd6ea3aed768634ebbcb98cb7a523712` |
| Date (commit) | 2026-10-27 |
| License | Apache-2.0 (see [LICENSE](./LICENSE)) |
| In-scope subtree | `src/cartservice` (converted in place) |
| Deferred | Go services (frontend, checkout, …) — Graft Available matrix has no Go |

In-place conversion of the **cartservice** gRPC boundary to Graft Receiver + converted tests. Real Go S2S cart clients are a documented product gap (see MIGRATION.md).
