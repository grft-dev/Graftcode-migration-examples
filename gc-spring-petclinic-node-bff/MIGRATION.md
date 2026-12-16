# Migration notes — Day-8 petclinic Node BFF (**QUARANTINED**)

> **Status (2026-12-16):** Not a completed in-place Graftcode migration. Day-8 shipped an
> **additive** surgical pack (in-memory store, `*Json` APIs, invented Node BFF fixtures).
> Boss review on `b379971` rejected that quality class. True in-place rebuild **aborted** —
> upstream has **no Node BFF** to convert. Gap filed for Michał. Do **not** invent fixtures
> or rebrand Day-8 as in-place.

## Verdict

**STOP.** Self-audit **FAIL** for “migration.” Safe catalog fate: quarantine / relabel fixture
until Michał decides whether a polyglot Java→Node story without a real Node caller path can
ever be a migration (vs fixture-only, like php-node / ruby-dotnet).

## What Day-8 shipped (honest)

| Area | Path | Honesty |
|---|---|---|
| Customers Receiver | `src/Graft/customers-receiver/` | Additive façade; not upstream `OwnerResource` / JPA |
| In-memory store | `CustomersStore` | Not JPA/`OwnerRepository` / MySQL |
| Public surface | `getOwnerJson` / `getPetJson` / CSV strings | `*Json` bags, not DTOs |
| Node BFF caller | `src/Graft/fixtures/node-bff-caller/` | **Invented** — no upstream Node package |
| REST control | `src/Graft/fixtures/rest-control/` | Matched invented façade, not upstream HTTP |
| Lifecycle | `smoke.mjs` / `bench.mjs` / `flip.mjs` | Uses `process.exit` (Hypertube loop hack) |

`MIGRATION.md` already said: Graft path is **additive**; deleting upstream WebClient from a
full fork was out of scope.

## Why rebuild stopped (blockers)

Compared to merged Boutique cart (#16), currency (#17), FastAPI items (#19):

1. **No upstream Node BFF.**  
   [spring-petclinic-microservices](https://github.com/spring-petclinic/spring-petclinic-microservices)
   @ `13ada3ceb08d51569ce8a0fbb20f34ca64a6ef8c` is Java services + Java API gateway
   (`CustomersServiceClient` / WebClient) + browser Vue/JS static scripts (`fetch` to REST).
   There is **no** Node.js BFF package. Inventing one recreates Day-8 and fails boss bars.

2. **Real S2S callers are Java (or browser HTTP).**  
   - Convert `CustomersServiceClient` → Graft is **Java→Java** (sibling Day-3
     `gc-spring-petclinic-microservices` territory) — not the sold Java→Node pair.  
   - Browser `static/scripts` cannot package-install Graft (same class as FastAPI React /
     t3 `useTRPC` gaps — PR #18). Do **not** invent Node fixtures as substitute callers.

3. **Boss bars fail on Day-8 residue alone.**  
   In-memory vs JPA MySQL; `*Json`; fixture callers; additive glue; `process.exit`; no
   converted upstream tests (`PetResourceTest` / gateway tests never in this folder).

4. **Net LOC cannot go negative as a “migration.”**  
   No Node BFF glue exists to delete. Adding Graft + inventing callers is positive LOC.

## What we did not do (on purpose)

- Vendor full petclinic and claim Java→Node after inventing a BFF
- Rebrand Day-8 with DTO / SQL lipstick as in-place
- Convert only Java gateway WebClient and market it as this folder’s Node BFF story
- Invent around sibling quarantine walls (modular monolith #15, payments-py #21, t3 #18)

## Ask for Michał

See Project store: `docs/migrations/gc-spring-petclinic-node-bff-inplace-gap-michal.md`
(+ PDF/HTML).

## Secrets

Never commit `GRAFTCODE_PROJECT_KEY` / `HYPERTUBE_KEY` / `hypertube.lic`.
