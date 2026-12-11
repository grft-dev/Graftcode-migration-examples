# Migration notes — Day-6 FastAPI items (Python → Node)

## Fit disclosure

| Question | Answer |
|---|---|
| Language pair | **Python 3 Receiver → Node.js/TypeScript Caller** |
| Package-install callers? | Yes — npm Graft from Project Key registry |
| Public anonymous HTTP retained? | Yes — browser/OpenAPI path **not** migrated; REST control kept for A/B |
| Streaming? | No — unary only |
| Unsupported langs deferred? | Go N/A here; full FastAPI template FE/auth/DB deferred |

## What changed

Surgical façade for the upstream **items** domain (`title` + `description`):

1. Python `ItemReceiver` (`@staticmethod`, portable `str`/`int`/`bool`; lists/objects as JSON strings).
2. Host with `gg --runtime python --types item_receiver.ItemReceiver`.
3. Node Caller installs `@graft/pypi-item-receiver_*` and calls camelCased methods (`createItem`, …).
4. Matched FastAPI REST control (`fixtures/rest-item-control`) for fair OpenAPI/HTTP lane.

Additive path — does **not** delete upstream FastAPI routes from a full template tree.

## Topology flip

Same Node Caller; change `GraftConfig.host` only (`inmemory` ↔ `ws://…/ws`). Timed results in [`benchmarks/SPEED.md`](./benchmarks/SPEED.md).

REST control flip is **N/A** without new host + base URL / OpenAPI regen.

## Scenario metrics picked

Audience tags: `fe-to-be` · `openapi-replace` · `cross-language` · `topology-flip` · `python-node`

| Extra | Result |
|---|---|
| Timed flip + files | Measured (0.132 s / 0 files; host retarget 0.129 s) |
| REST/OpenAPI latency A/B | Measured — Graft remote ~3.7× (c=1) / ~2.7× (c=4) vs REST on this loopback pack |
| Client glue / typed install | npm Graft from Vision; camelCase rename disclosed |
| Auth / Postgres | Deferred (honest out-of-scope) |

## Glue LOC

Include list: [`src/Graft/glue-include-list.txt`](./src/Graft/glue-include-list.txt) — **~839** lines across façade + fixtures + scripts (**additive**). Do not claim LOC reduction of the full FastAPI template.

## Ops notes learned this day

1. Python `--types` filter needs **module-qualified** name: `item_receiver.ItemReceiver` (bare `ItemReceiver` matches 0 classes).
2. `libpython3-dev` required on Linux for Hypertube Python launcher.
3. Node Graft camelCases Python snake_case methods.
4. npm package id is `@graft/pypi-item-receiver_<hash>` (Receiver ecosystem prefix).
5. Inmemory needs `hypertube-binaries` + docs-sample `HYPERTUBE_KEY` (not Project Key).
6. Avoid polluted user-site OpenTelemetry conflicting with GMA when analyzing without type filters.
