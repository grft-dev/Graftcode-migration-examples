# Upstream pin

| Field | Value |
|---|---|
| Project | [spring-petclinic/spring-petclinic-microservices](https://github.com/spring-petclinic/spring-petclinic-microservices) |
| Commit | `13ada3ceb08d51569ce8a0fbb20f34ca64a6ef8c` |
| Date fetched | 2026-12-16 (Europe/Warsaw) — cadence label **Day-8 / 2026-12-13** catch-up |
| License | Apache-2.0 (see [LICENSE](./LICENSE)) |
| Scope | Day-8 surgical **customers** façade → invented Node edge/BFF (reuse Day-3 patterns); not full Spring Cloud stack |
| Honesty | **QUARANTINED 2026-12-16** — additive fixture pack; upstream has **no Node BFF**. See [MIGRATION.md](./MIGRATION.md). |

Also recorded in [UPSTREAM.sha](./UPSTREAM.sha).

Sibling Day-3 folder (same upstream, Java→Java): [`gc-spring-petclinic-microservices`](../gc-spring-petclinic-microservices/).
Real upstream customers callers: api-gateway `CustomersServiceClient` (WebClient) + browser `static/scripts` — not a Node package.
