# Upstream pin

| Field | Value |
|---|---|
| Project | [GoogleCloudPlatform/microservices-demo](https://github.com/GoogleCloudPlatform/microservices-demo) (Online Boutique) |
| Commit | `c7cb6d5bfd6ea3aed768634ebbcb98cb7a523712` |
| Date (commit) | 2026-10-27 |
| License | Apache-2.0 (see [LICENSE](./LICENSE)) |
| In-scope subtree | `src/cartservice` (C# cart + Redis store + `Cart.proto`) |
| Deferred | Go services (frontend, checkout, productcatalog, shipping, …) — not in Graft Available matrix |

Surgical showcase: only the **cart** boundary is Grafted (.NET Receiver → Node Caller). Other Boutique languages are unchanged / out of scope.
