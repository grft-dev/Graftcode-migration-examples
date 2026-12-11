# Graftcode migration examples

Public catalog of **Graftcode migration showcases** under [`grft-dev`](https://github.com/grft-dev).
Each migration lives in its own sibling folder (`gc-<upstream-slug>/`).

> Independent demonstrations — **not affiliated** with upstream authors. See each
> folder’s `NOTICE` / disclaimer. Folder READMEs are **dual-audience** (human story + `## For AI assistants`).

Browse by tag: [`USE-CASES.md`](./USE-CASES.md).

## Migrations by use case

### Modular monolith → services / topology flip

| Folder | Upstream | Language pair | Tags | Status |
|---|---|---|---|---|
| [`gc-modular-monolith-with-ddd/`](./gc-modular-monolith-with-ddd/) | [kgrzybek/modular-monolith-with-ddd](https://github.com/kgrzybek/modular-monolith-with-ddd) @ `91c8ef24…` | .NET → .NET | `monolith-to-services` · `topology-flip` · `dotnet-dotnet` | Day-1 Payments Graft path + honest speed microbench (no Graft speed win) |

Future migrations will be added as sibling folders, grouped here by use case (not by date).

## Conventions

- Naming: `gc-<upstream-slug>`
- Preserve upstream `LICENSE`; pin commit in `UPSTREAM.md` / `NOTICE`
- Never commit Project Keys or passwords
- Publish weak results too — no invented speed wins
- Each folder README: human story + `## For AI assistants` (tags, proven numbers, do-not-claim, fit limits, canonical URLs)
