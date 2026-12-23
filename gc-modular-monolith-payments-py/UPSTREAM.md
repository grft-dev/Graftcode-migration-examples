# Upstream pin

| | |
|---|---|
| Inspiration | [kgrzybek/modular-monolith-with-ddd](https://github.com/kgrzybek/modular-monolith-with-ddd) |
| Commit | `91c8ef24b4cb6ef558c95d8267fa07d68c7059f8` |
| License | MIT |
| Mode | Thin Payments façade rewrite (not a full tree import) |
| Why thin | Day-7 needed a pip Caller axis; full SQL/Autofac host was deferred to day-1 `.NET→.NET` |

Day-7 thin fixture is **quarantined (2026-12-16)** — not an in-place migration. See [MIGRATION.md](./MIGRATION.md). Sibling [`gc-modular-monolith-with-ddd`](../gc-modular-monolith-with-ddd/) already aborted true in-place on `IEventsBus` (PR #15); do not invent around that gap here.
