# Migration notes — Day-13 Online Boutique Python→Node (QUARANTINE)

## Verdict

**STOP** — do **not** publish as a true in-place **Python 3 → Node.js** migration.

Matrix Day-13 shortlist hook suggested “Python email/recs → Node payment/currency Callers.” That pair **does not exist upstream**. Selling it would invent topology — the same class of failure as quarantined [`gc-online-boutique-recs-email`](../gc-online-boutique-recs-email/) (#22: invented email↔recs). **Do not reinvent that pair.**

Pinned: [GoogleCloudPlatform/microservices-demo](https://github.com/GoogleCloudPlatform/microservices-demo) @ `c7cb6d5bfd6ea3aed768634ebbcb98cb7a523712`.

## What the upstream graph actually is

| Service | Lang | Real callers | Outbound peers |
|---|---|---|---|
| `recommendationservice` | Python | **Go** `frontend` | **Go** `productcatalogservice` |
| `emailservice` | Python (dummy mail) | **Go** `checkoutservice` | none |
| `paymentservice` | Node | **Go** `checkoutservice` | none (self-contained charge) |
| `currencyservice` | Node | **Go** frontend/checkout | none (rates JSON) |

JS/TS in this pin: only `src/currencyservice/*` and `src/paymentservice/*`. **No Node file calls email or recommendations.**

Already merged Boutique surgicals: cart (#16, .NET in-place), currency (#17, Node in-place). Remaining payment alone would be **Node→Node**, not Day-13’s pair.

## Why Day-13 Boutique Python→Node fails boss bars

1. **No Python Receiver → Node Caller edge** — inventing payment/currency as callers of email/recs is fixture fiction.
2. **Real S2S callers are Go** — deferred until Go is Available (same Michał gap as cart/currency).
3. **Recs needs Go productcatalog** — already gapped in #22; local JSON invents persistence.
4. **Emailservice is DummyEmailService** — no real persistence; converting it does not create a Node caller.
5. **Zero upstream tests** on email/recs for conversion; inventing a Node suite recreates additive packs.

## Same-turn next candidates (also blocked for honest Python→Node)

| Candidate | License | Why not |
|---|---|---|
| [fastapi/full-stack-fastapi-template](https://github.com/fastapi/full-stack-fastapi-template) | MIT | Already in-place as **python→python** (#19); React OpenAPI is browser/public HTTP (deferred) — inventing Node BFF forbidden |
| [instana/robot-shop](https://github.com/instana/robot-shop) @ `55292e21…` | Apache-2.0 (**archived**) | Real S2S is **Python payment → Node cart/user** (Python *Caller*). Browser Angular hits payment over public HTTP. Wrong direction for Day-13; no Node package-install Caller of a Python Receiver |
| [open-telemetry/opentelemetry-demo](https://github.com/open-telemetry/opentelemetry-demo) | Apache-2.0 | `recommendation` is now **Java**; Node frontend→recs would be java→node. Python `chatbot`/`mcp` are Gradio/MCP edges, not Node package-install Callers of a Python Receiver with convertible tests |
| [dapr/quickstarts](https://github.com/dapr/quickstarts) `service_invocation/{python,javascript}` | Apache-2.0 | Language-siloed samples — fixture territory; not an in-place product migration |
| Boutique `shoppingassistantservice` | Apache-2.0 | Python Flask + AlloyDB/Gemini; not a controlled unary S2S glue story; callers are not Node package-install |

## What we did not ship (on purpose)

- Additive `src/Graft/` Python Receiver + invented Node payment/currency callers
- Rebranding #22 recs-email fiction as Day-13
- Converting `paymentservice` alone and labeling it Python→Node
- Language-coverage fixture sold as migration
- Vendoring full Boutique only to claim partial conversion

## Gap for Michał

Project store: `docs/migrations/gc-online-boutique-python-node-inplace-gap-michal.md` (+ html/pdf under `docs/`).

## Checklist (boss)

- [x] No additive Graft path sold as migration
- [x] No invented Node Caller / fictional email↔recs↔payment topology
- [x] License-first shortlist + same-turn alternate scan
- [x] Sibling #22 respected (do not reinvent)
- [ ] In-place conversion — **N/A (stopped)**
