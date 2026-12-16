# Benchmarks — gc-create-t3-turbo

Fair-comparison harness for Day-4 Node→Node vs-tRPC proof.

Principles: Project [`principles/fair-comparison`](../../../) (same workload, machine, auth floor). This showcase uses **unauthenticated** lanes on both sides and an in-memory store (Postgres deferred).

| Path | Contents |
|---|---|
| [`SPEED.md`](./SPEED.md) | Method, ratios, raw tables, flip timings |
| [`MCP-PROOF.md`](./MCP-PROOF.md) | MCP simplicity LOC/files/steps vs hand-rolled control |
| [`TOKEN-COST.md`](./TOKEN-COST.md) | Fixed agent task: Graft MCP vs tRPC exploration (scripted + UI template) |
| [`results/`](./results/) | Fresh run JSON (incl. `mcp-smoke.json`, `mcp-token-harness.json`) |
| [`graftcode/`](./graftcode/) | Graft lane copies + `topology-flip.json` + `machine.txt` |
| [`baseline/`](./baseline/) | tRPC HTTP control copies |

See folder [`../MIGRATION.md`](../MIGRATION.md) for fit disclosure and dual-path notes.
