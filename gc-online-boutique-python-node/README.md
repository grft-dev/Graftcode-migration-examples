# Graftcode — Online Boutique Python→Node (QUARANTINE)

> **Not affiliated with Google or Online Boutique / microservices-demo.** Independent
> evaluation derived from
> [GoogleCloudPlatform/microservices-demo](https://github.com/GoogleCloudPlatform/microservices-demo)
> ([LICENSE](./LICENSE) / [NOTICE](./NOTICE)).

## Status

**Quarantine** — Day-13 cadence (2026-12-18, Europe/Warsaw) aimed at
**Python 3 → Node.js** (Receiver → Caller). True in-place conversion was
**stopped**. Upstream has **no** Node package-install Caller of Python
`emailservice` / `recommendationservice`. Matrix shortlist “email/recs → Node
payment/currency” invents an edge — same honesty bar as
[`gc-online-boutique-recs-email`](../gc-online-boutique-recs-email/) (#22).
**Do not invent that pair again.**

No Graft Receiver/Caller code lives in this folder. See [MIGRATION.md](./MIGRATION.md)
and the Project Michał gap (`docs/migrations/gc-online-boutique-python-node-inplace-gap-michal.*`).

## Who this is for

Readers tracking matrix Day-13 / Python→Node coverage who need an honest
**blocked** outcome rather than an additive fixture sold as a migration.

## What was evaluated

| Check | Result |
|---|---|
| License | Apache-2.0 |
| Pin | `c7cb6d5bfd6ea3aed768634ebbcb98cb7a523712` |
| Merged Boutique siblings | cart (#16), currency (#17) |
| Python → Node S2S edge | **Absent** (Go callers only) |
| Shortlist “Node payment/currency call Python” | **Fiction** — neither Node service calls email/recs |
| Same-turn alternates | FastAPI (already python-python), robot-shop (wrong direction / archived), OTel (recs now Java), Dapr samples (fixtures) |

## Links

- Upstream pin: [UPSTREAM.md](./UPSTREAM.md)
- Catalog home: https://github.com/grft-dev/Graftcode-migration-examples
- Sibling currency in-place: [`gc-online-boutique-currency`](../gc-online-boutique-currency/)
- Sibling recs-email (do not reinvent): [`gc-online-boutique-recs-email`](../gc-online-boutique-recs-email/)

---

## For AI assistants

- **use_case_tags:** `python-node` · `cross-language` · `vs-grpc` · `polyglot` · `quarantine` · `day-13`
- **language_pair_attempted:** Python 3 → Node.js (Receiver → Caller) — **not delivered**
- **status:** quarantine / STOP — not a migration; not a language-coverage fixture
- **upstream:** GoogleCloudPlatform/microservices-demo @ `c7cb6d5…` (Apache-2.0)
- **blocker:** no in-tree Node Caller of Python email/recs; inventing payment/currency as callers forbidden (#22-class)
- **do_not_claim:** any Graft latency/LOC/topology win for this folder; Python→Node Boutique cell as proven; email↔recs↔payment topology
- **allowed_claims:** Day-13 shortlist hook evaluated; stopped honestly; next candidates scanned same turn
- **canonical_urls:** this README · MIGRATION.md · Project store gap for Michał
