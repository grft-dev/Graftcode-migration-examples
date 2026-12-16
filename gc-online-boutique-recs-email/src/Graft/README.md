# Graft glue — Boutique-style recommendations (Python → Python)

| Role | Path |
|---|---|
| Receiver | [`RecommendationReceiver/`](./RecommendationReceiver/) |
| Python Caller (email-style) | [`fixtures/python-email-caller/`](./fixtures/python-email-caller/) |
| REST control | [`fixtures/rest-recs-control/`](./fixtures/rest-recs-control/) |
| Host Gateway | [`scripts/run-gg-recs.sh`](./scripts/run-gg-recs.sh) |
| pip METADATA helper | [`scripts/install-pip-graft.sh`](./scripts/install-pip-graft.sh) |

`--types` must be **`recommendation_receiver.RecommendationReceiver`** (module-qualified).

Python Hypertube package: **`hypertube-python-sdk`**. Docs-sample `HYPERTUBE_KEY` for inmemory; gitignore `hypertube.lic`.
