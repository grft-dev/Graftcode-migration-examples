# Migration notes — Day-12 spring-petclinic-kotlin (QUARANTINE)

## Verdict

**STOP** — do **not** publish as a true in-place **Kotlin (JVM) → Node.js** migration.

Upstream [spring-petclinic-kotlin](https://github.com/spring-petclinic/spring-petclinic-kotlin) @ `c8a715b8…` is an Apache-2.0 Kotlin Spring Boot **Thymeleaf monolith**. It has:

- MVC `@Controller`s (HTML views + a small `vets.json` / `vets.xml` surface)
- Spring Data JPA + H2/MySQL
- MockMvc / repository tests in **Kotlin**
- **No** Node.js / npm package-install Caller in tree
- **No** S2S REST/gRPC boundary between services (single process)

Inventing a Node BFF / fixture Caller to sell the Day-12 matrix pair would repeat quarantine **#23** (`gc-spring-petclinic-node-bff`).

## What we did not ship (on purpose)

- Additive `src/Graft/` Kotlin Receiver + invented Node callers
- `*Json` string bags / in-memory store lipstick over JPA
- `process.exit` Hypertube hacks
- Relabeling a language-coverage fixture as a “migration”
- Vendoring the full tree only to claim partial conversion

## In-place path that would be honest (not Day-12 pair)

| Target | Feasibility |
|---|---|
| Convert Kotlin MockMvc scenarios → Graft Receiver with `@JvmStatic` companions; keep JPA | Possible as **Kotlin/JVM → Kotlin/JVM** (like FastAPI deferred React → python-python). Still a **monolith MVC→Graft** architecture change for browser HTML — weak glue story vs microservices REST. |
| Kotlin → **Node** | **Blocked** until an upstream with a real Node package-install Caller exists (or Michał authorizes fixture-only labeling). |

## Next candidates tried same turn (also blocked for Kotlin→Node)

| Candidate | License | Why not |
|---|---|---|
| [idugalic/digital-restaurant](https://github.com/idugalic/digital-restaurant) | Apache-2.0 | Kotlin microservices, but glue is **Axon/Kafka/RabbitMQ** eventing; JS is browser STOMP static — not a Node Graft Caller |
| [opexdev/core](https://github.com/opexdev/core) + [js-api-client](https://github.com/opexdev/js-api-client) | MIT | Huge exchange; JS client is **public HTTP axios** for React (docs: keep REST for arbitrary public HTTP); cross-repo; Keycloak/Kafka scale |
| [winterbe/spring-kotlin-react-demo](https://github.com/winterbe/spring-kotlin-react-demo) | MIT | Stale; browser React only — same public-HTTP / invent-BFF wall |
| [dustinsand/hex-arch-kotlin-spring-boot](https://github.com/dustinsand/hex-arch-kotlin-spring-boot), [ESchouten/CleanArchitecture](https://github.com/ESchouten/CleanArchitecture) | MIT | Kotlin-only — no Node Caller |
| [rkudryashov/microservices-example](https://github.com/rkudryashov/microservices-example) | Apache-2.0 | **Archived**; all-Kotlin Spring Cloud |

## Gap for Michał

Project store: `docs/migrations/gc-spring-petclinic-kotlin-inplace-gap-michal.md` (+ html/pdf).

## Checklist (boss)

- [x] No additive Graft path sold as migration
- [x] No invented Node Caller
- [x] License-first shortlist hook evaluated
- [x] Next candidates scanned same turn
- [ ] In-place conversion — **N/A (stopped)**
