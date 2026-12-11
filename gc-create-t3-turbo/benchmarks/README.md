# Benchmarks — gc-create-t3-turbo

Fair-comparison harness for Day-4 Node→Node vs-tRPC proof.

Principles: Project [`principles/fair-comparison`](../../../) (same workload, machine, auth floor). This showcase uses **unauthenticated** lanes on both sides and an in-memory store (Postgres deferred).

| Path | Contents |
|---|---|
| [`SPEED.md`](./SPEED.md) | Method, ratios, raw tables, flip timings |
| [`results/`](./results/) | Fresh run JSON |
| [`graftcode/`](./graftcode/) | Graft lane copies + `topology-flip.json` + `machine.txt` |
| [`baseline/`](./baseline/) | tRPC HTTP control copies |

See folder [`../MIGRATION.md`](../MIGRATION.md) for fit disclosure and dual-path notes.
