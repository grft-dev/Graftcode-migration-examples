# Migration notes — `gc-online-boutique-recs-email`

## Boundary

| Item | Choice |
|---|---|
| Upstream hook | Online Boutique `recommendationservice` ListRecommendations + emailservice-style Caller |
| Pair | **Python 3 Receiver → Python 3 Caller** |
| Surface | Portable unary: `ping`, `catalog_*`, `list_recommendations_json`, `set_seed`, `reset_catalog` |
| Catalog | Fixed in-process SKU list (no Go `productcatalogservice`) |
| Dual-path | Graft (inmemory + remote) + REST control with same semantics |
| Deferred | Full Boutique mesh, gRPC stubs lane, Day-13 Python→Node polyglot |

## What replaced what

| Before (conceptual) | After (this showcase) |
|---|---|
| gRPC `ListRecommendations` + generated stubs between Python services | Graft pip package + `GraftConfig.host` |
| productcatalog Go dependency | Seeded `_catalog_store` (import-time side effect documented) |
| Hard-wired service address | Config-only flip: `inmemory` ↔ `ws://…` |

## Topology flip

- Graft: **config/env only** (0 files). Timed in [benchmarks/results/topology-flip.json](./benchmarks/results/topology-flip.json).
- REST / gRPC config-only flip: **N/A** — needs new host + client base URL / stubs (documented, untimed).

## Import / init side-effect discipline

`_catalog_store.py` reseeds at import. Gateway GMA loads the Receiver once per process. Callers must call `reset_catalog` / `set_seed` for reproducible benches — do not rely on re-importing the private module across processes.

## pip notes

- Vision line shape: `graft-pypi-recommendation-receiver-hashid-<id>==1.0.0`
- Import package: `graft_pypi_recommendation_receiver_<id>`
- Module id for remote: `recommendation-receiver`
- Day-7 METADATA `1.0.0+0` caveat: helper [`src/Graft/scripts/install-pip-graft.sh`](./src/Graft/scripts/install-pip-graft.sh) (this run’s wheel installed cleanly under a venv)
- Hypertube: `hypertube-python-sdk`; docs-sample `HYPERTUBE_KEY`; gitignore `hypertube.lic`

## Fit disclosure

- Package-install Callers: **yes** (pip)
- Public anonymous Boutique HTTP: **retained / out of scope**
- Streaming: **not used**
- Unsupported langs (Go): **deferred**
