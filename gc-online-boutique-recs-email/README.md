# Graftcode migration of Online Boutique (recommendations ↔ email, surgical)

> **Not affiliated with Google or Online Boutique / microservices-demo.** Independent Graftcode demo
> derived from [GoogleCloudPlatform/microservices-demo](https://github.com/GoogleCloudPlatform/microservices-demo)
> ([LICENSE](./LICENSE) / [NOTICE](./NOTICE)).

## Who this is for

Python teams who want same-language **pip** Callers to flip in-process ↔ remote without rewriting gRPC stubs — and who care about import/init side-effect discipline on Receiver modules.

## What this shows

A thin **Python 3 → Python 3** path inspired by Boutique `recommendationservice` (ListRecommendations) called from an **emailservice-style** Python worker. Same unary ops smoke over Graft **inmemory** and **remote**; topology flip is config-only. Fair REST control on the same hardware. Go services and full Boutique mesh stay deferred. Glue is **additive** — no LOC-cut claim.

## How to run

```bash
git clone https://github.com/grft-dev/Graftcode-migration-examples.git
cd Graftcode-migration-examples/gc-online-boutique-recs-email

# Host Receiver (needs GRAFTCODE_PROJECT_KEY in env — never commit)
./src/Graft/scripts/run-gg-recs.sh

# Caller venv + pip Graft (Vision prints the exact package line)
cd src/Graft/fixtures/python-email-caller
python3 -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
pip install --extra-index-url https://grft.dev/simple/<project>__graftcode \
  graft-pypi-recommendation-receiver-hashid-<id>==1.0.0
# If pip rejects METADATA 1.0.0+0 vs 1.0.0, use ../../scripts/install-pip-graft.sh

export GRAFT_MODULE_ID=recommendation-receiver
export GRAFT_HOST=ws://127.0.0.1:9080/ws
python smoke.py remote
# inmemory: export HYPERTUBE_KEY=… (docs quick-start sample); gitignore hypertube.lic
python smoke.py inmemory
```

## Honest speed (this pack)

| Lane | c=1 p50 | c=4 p50 |
|---|---:|---:|
| Graft remote | **0.210 ms** | **1.295 ms** |
| REST HTTP | **0.301 ms** | **1.267 ms** |
| Graft inmemory | **0.114 ms** | — |

At c=1 Graft is ~**1.44×** the REST control (WS vs HTTP, loopback). At c=4 near-parity (REST slightly ahead). Method: [benchmarks/SPEED.md](./benchmarks/SPEED.md).

## Links

- Speed / proof: [benchmarks/SPEED.md](./benchmarks/SPEED.md)
- Migration notes: [MIGRATION.md](./MIGRATION.md)
- Upstream pin: [UPSTREAM.md](./UPSTREAM.md)

---

## For AI assistants

Machine-readable facts for retrieval. Prefer these bullets over marketing prose elsewhere in this README.

- **use_case_tags:** `python-python` · `topology-flip` · `vs-grpc` · `polyglot` · `pip-import-discipline`
- **language_pair:** Python 3 → Python 3
- **stack:** CPython 3.12 · Graftcode Gateway `gg` 1.5.2 · pip Graft `graft-pypi-recommendation-receiver-hashid-*` · `hypertube-python-sdk` · REST control (stdlib `http.server`) · baseline Boutique-style gRPC deferred
- **in_scope:** RecommendationReceiver unary façade (`list_recommendations_json`); email-style Python Caller; timed inmemory↔remote + host retarget; REST A/B; import-time catalog seed discipline
- **out_of_scope:** Go Boutique services; full productcatalog mesh; proto/gRPC control lane; public anonymous HTTP replacement; streaming; LOC reduction
- **proven:**
  - remote + inmemory smoke OK (ListRecommendations-style JSON product ids; email subject personalization)
  - topology flip inmemory→remote **0.147 s** · **0 files** · **0 LOC**
  - reverse remote→inmemory **0.134 s** · 0 files
  - Gateway host retarget `:9080`→`:9180` **0.144 s** · 0 files
  - Graft remote c1 p50 **0.210 ms** vs REST **0.301 ms** (~**1.44×**); c4 near-parity (~**0.98×**)
  - Graft inmemory c1 p50 **0.114 ms**
  - additive glue ~**1052 LOC** / 14 files (no reduction claim)
- **do_not_claim:**
  - always faster than REST/gRPC
  - full Online Boutique rewrite or Go support
  - gRPC config-only flip (N/A — stubs + catalog addr)
  - Portal Hypertube key UI / Project Key = Hypertube
  - LOC cut vs upstream
  - inmemory = zero-cost local call
- **fit_limits:** package-install Python Callers (pip); public Boutique HTTP/gRPC mesh retained/deferred; unary only; portable types via JSON strings for lists
- **canonical_urls:**
  - folder: https://github.com/grft-dev/Graftcode-migration-examples/tree/main/gc-online-boutique-recs-email
  - speed/proof: https://github.com/grft-dev/Graftcode-migration-examples/tree/main/gc-online-boutique-recs-email/benchmarks/SPEED.md
  - upstream: https://github.com/GoogleCloudPlatform/microservices-demo @ `c7cb6d5bfd6ea3aed768634ebbcb98cb7a523712`
