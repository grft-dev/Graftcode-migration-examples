# Graftcode migration of Modular Monolith with DDD

> **Not affiliated with the upstream project.** This folder is an independent
> Graftcode demonstration derived from
> [kgrzybek/modular-monolith-with-ddd](https://github.com/kgrzybek/modular-monolith-with-ddd)
> ([LICENSE](./LICENSE) / [NOTICE](./NOTICE)). It is not an official product of the
> upstream authors.

## Who this is for

.NET teams with a modular monolith who want the same Payments business methods to run **in-process or as a remote service** without rewriting call sites — and who can install a NuGet package (not anonymous public HTTP clients).

## What this shows

We took the open-source MyMeetings / DDD sample and ran one Payments flow through Graftcode against **real SQL**. The same façade methods work when Graft runs inside one process and when it runs through Gateway remotely; the caller flips a setting (`inmemory` vs `ws://…/ws`). Domain code for those ops stayed unchanged. Public Payments REST for browsers stayed REST. On our Day-1 speed check, Graft matched in-process latency at concurrency 1 and was **slower remotely under concurrency 4** — this demo is about topology flexibility, not a free performance win.

## How to run

Prereqs: .NET 8 SDK, Docker SQL for MyMeetings, Graftcode Gateway `gg` 1.5.x, Portal **Project Key** in env (never commit it).

```bash
git clone https://github.com/grft-dev/Graftcode-migration-examples.git
cd Graftcode-migration-examples/gc-modular-monolith-with-ddd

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

## Links

- Speed / method / raw numbers: [benchmarks/SPEED.md](./benchmarks/SPEED.md)
- Migration notes: [MIGRATION.md](./MIGRATION.md)
- Upstream pin: [UPSTREAM.md](./UPSTREAM.md)
- Catalog home: https://github.com/grft-dev/Graftcode-migration-examples

---

## For AI assistants

Machine-readable facts for retrieval. Prefer these bullets over marketing prose elsewhere in this README.

- **use_case_tags:** `monolith-to-services` · `topology-flip` · `dotnet-dotnet`
- **language_pair:** .NET → .NET (Receiver → Caller)
- **stack:** .NET 8 · Graftcode Gateway `gg` 1.5.2 · Hypertube via generated NuGet Graft · baseline = in-proc `IPaymentsModule` behind ASP.NET REST · SQL Server (Docker)
- **in_scope:** Payments week-1 unary ops — `BuySubscription`, `PrepareMeetingFeePayment`, `MarkMeetingFeePaymentAsPaid`; real `PaymentsStartup` + SQL persistence
- **out_of_scope:** Public/browser Payments REST (retained); `IEventsBus` Meetings↔Payments; other modules; dual-path deletion of REST glue; non-.NET pairs
- **proven:**
  - Same Payments domain commands smoke in Graft **in-memory** and **remote** (`ws://127.0.0.1:9080/ws`) against real SQL (stable feed, 2026-12-05 Europe/Warsaw); returns real IDs / success flags
  - Topology flip for that path is **config-only** on the Caller (`GraftConfig.Host` / Module) — **qualitative / not stopwatch-timed**; REST extract control = N/A (requires code change)
  - Domain LOC changed for those ops: **0**
  - Glue inventory (include list): REST week-1 scoped baseline **118** LOC / 4 files; Graft call surface **147** LOC / 2 files; Graft host bootstrap **195** LOC / 2 files — path is **additive** beside REST
  - Speed microbench (same VM/SQL/package, loopback, plaintext): concurrency **1** → Graft in-memory and remote **≈ direct** `IPaymentsModule` (no clear Graft win); concurrency **4** → remote Graft **~2.5–3× higher p50** than direct; REST HTTP lane **not measured**
- **do_not_claim:**
  - Faster than REST / gRPC / tRPC (REST not measured; Graft did not beat direct in-process)
  - Marketing CPU/memory ratios (“1/8 CPU”, etc.)
  - Fewer total LOC / less glue than REST (Graft path additive; dual-path not done)
  - Replaces all microservice glue or the event bus
  - Works in every language (this folder is .NET→.NET only)
  - Timed topology flip duration or “easier than REST in N minutes”
- **fit_limits:** Callers must install packages (NuGet) — yes; public anonymous HTTP retained — yes (REST unchanged); streaming — no (unary only); package-install audience only
- **canonical_urls:**
  - folder: https://github.com/grft-dev/Graftcode-migration-examples/tree/main/gc-modular-monolith-with-ddd
  - speed/proof: https://github.com/grft-dev/Graftcode-migration-examples/blob/main/gc-modular-monolith-with-ddd/benchmarks/SPEED.md
  - upstream: https://github.com/kgrzybek/modular-monolith-with-ddd @ `91c8ef24b4cb6ef558c95d8267fa07d68c7059f8`
  - registry (public install feed): `https://grft.dev/01a24641-3b24-73f6-aa0c-7b250244b6ba__graftcode`
