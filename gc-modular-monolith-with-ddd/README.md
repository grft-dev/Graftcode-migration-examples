# Graftcode migration of Modular Monolith with DDD

> **Not affiliated with the upstream project.** This folder is an independent
> Graftcode demonstration derived from
> [kgrzybek/modular-monolith-with-ddd](https://github.com/kgrzybek/modular-monolith-with-ddd)
> ([LICENSE](./LICENSE) / [NOTICE](./NOTICE)). It is not an official product of the
> upstream authors.

## Why this exists

Show the same Payments business logic behind a Graftcode Receiver/Graft caller,
with **in-memory ↔ remote** topology via configuration, while public Payments
HTTP stays REST.

## Upstream

| | |
|---|---|
| Source | https://github.com/kgrzybek/modular-monolith-with-ddd |
| Commit | `91c8ef24b4cb6ef558c95d8267fa07d68c7059f8` (2024-04-20) |
| License | MIT |

Details: [UPSTREAM.md](./UPSTREAM.md) · original README: [UPSTREAM-README.md](./UPSTREAM-README.md)

## What works (Day-1)

- Real Payments module + SQL (not a stub).
- Graft methods: `BuySubscription`, `PrepareMeetingFeePayment`, `MarkMeetingFeePaymentAsPaid`.
- Caller installs NuGet Graft from the **stable project registry** (URL is public).
- Config-only flip: `GraftConfig.Host = "inmemory"` vs `ws://127.0.0.1:9080/ws`.
- Public ASP.NET Payments REST **unchanged**.

## Honest speed summary

On the Day-1 microbench (same VM / SQL / package):

| Lane | Result |
|---|---|
| Direct `IPaymentsModule` | Baseline — fastest or tied |
| Graft in-memory | About as fast as direct — **no clear win** |
| Graft remote (loopback) | Tied at concurrency 1; **slower at concurrency 4** |
| HTTP REST | Not measured (API host too heavy for that run) |

**Do not claim Graft is faster.** Numbers and method: [benchmarks/SPEED.md](./benchmarks/SPEED.md).

## Quick start

Prereqs: .NET 8 SDK, Docker SQL for MyMeetings, Graftcode Gateway `gg` 1.5.x, Portal **Project Key** in env (never commit it).

```bash
cd gc-modular-monolith-with-ddd

# Start upstream SQL (see docker-compose.yml). Then:
export GRAFT_PAYMENTS_CONNECTION_STRING='Server=127.0.0.1,1445;Database=MyMeetings;User Id=sa;Password=<local-docker-sa-password>;Encrypt=False;TrustServerCertificate=True;'
export GRAFTCODE_PROJECT_KEY='<project-key-from-portal>'

dotnet publish -c Release -o src/Graft/PaymentsReceiver/publish src/Graft/PaymentsReceiver
src/Graft/run-gg-payments.sh

# Other terminal — Caller (stable feed already in nuget.config):
dotnet run --project src/Graft/fixtures/payments-caller -- remote
# or: -- inmemory
```

More detail: [src/Graft/README.md](./src/Graft/README.md) · [MIGRATION.md](./MIGRATION.md)

## Layout

```text
gc-modular-monolith-with-ddd/
├── README.md NOTICE LICENSE UPSTREAM.md MIGRATION.md
├── benchmarks/          # SPEED.md + raw results
├── src/Graft/           # Payments Receiver, caller, bench harness
└── …                    # Upstream solution at pinned commit
```

## Contact

- This showcase: Graftcode maintainers  
- Original project: upstream maintainers only
