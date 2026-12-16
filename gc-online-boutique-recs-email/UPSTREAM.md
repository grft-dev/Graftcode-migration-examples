# Upstream pin

| Field | Value |
|---|---|
| Project | [GoogleCloudPlatform/microservices-demo](https://github.com/GoogleCloudPlatform/microservices-demo) (Online Boutique) |
| Commit | `c7cb6d5bfd6ea3aed768634ebbcb98cb7a523712` |
| Date (commit) | 2026-10-27 |
| License | Apache-2.0 (see [LICENSE](./LICENSE)) |
| In-scope inspiration (Day-9 residue) | `src/recommendationservice` ListRecommendations semantics; invented emailservice-style Python Caller |
| Deferred / blockers | Go `productcatalogservice` peer (recs data path); Go `frontend` / `checkoutservice` callers; email↔recs pair does not exist upstream |

**Quarantined 2026-12-16:** thin Python→Python Graft fixture under `src/Graft/` — **not** a full Boutique fork and **not** an in-place conversion. Sibling in-place wins: cart (#16), currency (#17).
