# Benchmarks

Reproduce on the same machine for Graft vs REST lanes.

1. Host Receiver: `../src/Graft/scripts/run-gg-recs.sh`
2. Caller venv + pip Graft (see folder README)
3. `python smoke.py remote` then `BENCH_OUT=… python bench.py remote 1 200 20`
4. REST: `python3 ../src/Graft/fixtures/rest-recs-control/server.py` then `bench.py`
5. Flip: `python flip.py` (optional `GRAFT_FLIP_HOST_B=ws://127.0.0.1:9180/ws`)

Fair-comparison principle: same hardware, same op semantics, disclosed transport difference (WS vs HTTP).
