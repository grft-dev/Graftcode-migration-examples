# Benchmarks — `gc-modular-monolith-payments-py`

Fair-comparison harness for Day-7 (.NET → Python 3 Payments façade).

## Reproduce

1. Publish Receiver + start Gateway (`src/Graft/scripts/run-gg-payments.sh`).
2. Install the Vision pip Graft (see [MIGRATION.md](../MIGRATION.md) for the `1.0.0` vs `1.0.0+0` wheel fix).
3. Start REST control: `python3 src/Graft/fixtures/rest-payments-control/server.py`
4. Smoke: `python3 smoke.py remote` / `inmemory` (needs `HYPERTUBE_KEY` docs sample for inmemory).
5. Flip: `FLIP_OUT_DIR=../../../../benchmarks/results GRAFT_FLIP_HOST_B=ws://127.0.0.1:9180/ws python3 flip.py`
6. Bench: `BENCH_OUT=… python3 bench.py remote 1 200 20` (and REST `bench.py`).

Same machine for both lanes. See [SPEED.md](./SPEED.md).
