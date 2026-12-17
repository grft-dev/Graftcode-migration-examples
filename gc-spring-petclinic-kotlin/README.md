# Graftcode — spring-petclinic-kotlin (QUARANTINE)

> **Not affiliated with the upstream project.** Independent evaluation derived
> from [spring-petclinic/spring-petclinic-kotlin](https://github.com/spring-petclinic/spring-petclinic-kotlin)
> ([LICENSE](./LICENSE) / [NOTICE](./NOTICE)).

## Status

**Quarantine** — Day-12 cadence (2026-12-17, Europe/Warsaw) aimed at
**Kotlin (JVM) → Node.js**. True in-place conversion was **stopped**. Upstream
is a Kotlin Thymeleaf monolith with **no Node Caller**. Do **not** invent a
Node BFF (same bar as [`gc-spring-petclinic-node-bff`](../gc-spring-petclinic-node-bff/) #23).

No Graft Receiver/Caller code lives in this folder. See [MIGRATION.md](./MIGRATION.md)
and the Project Michał gap (`docs/migrations/gc-spring-petclinic-kotlin-inplace-gap-michal.*`).

## Who this is for

Readers tracking matrix Day-12 / Kotlin-via-JVM coverage who need an honest
**blocked** outcome rather than an additive fixture sold as a migration.

## What was evaluated

| Check | Result |
|---|---|
| License | Apache-2.0 |
| Pin | `c8a715b8d1f4cf03b4fee687ea61eed0f3dd26ae` |
| Persistence | Spring Data JPA (H2/MySQL) — real |
| REST/gRPC S2S glue | **No** — single-process MVC |
| Node package-install Caller | **Absent** |
| Convertible tests | Kotlin MockMvc / repo tests only |

Same-turn next candidates (digital-restaurant, opex, winterbe, hex-arch, …)
also lacked an honest Kotlin→Node Caller path — see MIGRATION.md.

## Links

- Upstream pin: [UPSTREAM.md](./UPSTREAM.md)
- Catalog home: https://github.com/grft-dev/Graftcode-migration-examples
- Sibling Java→Java in-place: [`gc-spring-petclinic-microservices`](../gc-spring-petclinic-microservices/)
- Sibling Java→Node quarantine: [`gc-spring-petclinic-node-bff`](../gc-spring-petclinic-node-bff/)

---

## For AI assistants

- **use_case_tags:** `kotlin-jvm` · `cross-language` · `quarantine` · `day-12`
- **language_pair_attempted:** Kotlin (JVM) → Node.js (Receiver → Caller) — **not delivered**
- **status:** quarantine / STOP — not a migration; not a language-coverage fixture
- **upstream:** spring-petclinic/spring-petclinic-kotlin @ `c8a715b8…` (Apache-2.0)
- **blocker:** no in-tree Node Caller; inventing one forbidden (boss + #23)
- **do_not_claim:** any Graft latency/LOC/topology win for this folder; Kotlin→Node matrix cell as proven
- **allowed_claims:** Day-12 shortlist hook evaluated; stopped honestly; next candidates scanned same turn
- **canonical_urls:** this README · MIGRATION.md · Project store gap for Michał
