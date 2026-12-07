# Speed results: gc-modular-monolith-with-ddd (Day-1 Payments)

**Date:** 2026-12-05 14:47 Europe/Warsaw  
**Bucket:** Runtime (A) — fair microbench on **this same VM**, same SQL, same Graft package  
**Companion migration:** [`gc-modular-monolith-with-ddd.md`](../MIGRATION.md)  
**Framework:** [`../benchmark-framework.md`](../../README.md) · priorities [`../metric-priorities.md`](../../README.md)

---

## Plain-language verdict

| Lane | Winner / loser |
|---|---|
| **Direct `IPaymentsModule`** | **Fastest baseline** at concurrency 1 (narrowly). Reference for “no Graft.” |
| **Graft in-memory** | **Essentially tied** with direct on this machine — slightly slower Buy p50, Mark within noise / sometimes a hair faster under c=4. **No clear speed win.** |
| **Graft remote** (`ws://` Gateway, loopback) | **Tied with direct at concurrency 1** (surprisingly close). **Clear loser under concurrency 4** (~2.5–3× higher p50 than direct). |
| **HTTP REST** | **Skipped** — full ASP.NET API needs JWT/`HasPermission` and boots every module; not a cheap same-ops microbench on this VM. |

**Bottom line:** On Day-1 Payments against real SQL, Graft does **not** beat in-process `IPaymentsModule`. At single concurrency on loopback it is **about as fast**. Under modest concurrency, **remote Graft is slower**. Do **not** claim “1/8 CPU” or latency wins from this pack.

---

## Environment (disclosed)

| Item | Value |
|---|---|
| Machine | Cursor cloud VM (noisy-neighbor risk) |
| CPU | Intel Xeon (model string generic), **4 cores**, x86_64 |
| RAM | 15 GiB (≈2.7–3.7 GiB available during run; no swap) |
| OS | Ubuntu 24.04 · Linux 6.12.115+ |
| .NET | SDK **8.0.428** / runtime host 8.0.34 |
| Gateway | **gg 1.5.2** · ports 9080/9081 |
| DB | Docker SQL Server `mymeetingsdb` on `127.0.0.1:1445` (local) |
| Package | `graft.nuget.companyname.mymeetings.graft.paymentsreceiver_hgznzx` 1.0.0 from stable project feed |
| Security floor | **Plaintext loopback** (no TLS/auth on Graft calls) — raw-transport lane |
| Logging | `GRAFT_PAYMENTS_LOG_LEVEL=Warning` for all lanes |
| Fairness note | Gateway **stopped** during direct + in-memory runs so two Quartz hosts would not fight the same outbox tables |

---

## Method

- Ops: `BuySubscription` (timed) and `MarkMeetingFeePaymentAsPaid` (timed). Fee **prepare** is setup outside the Mark timer on every lane.
- Payload (tiny / business): Month / PL / 60 PLN; fee 100 PLN.
- Warm-up discarded, then timed iterations; error rate reported (all runs **0%** errors).
- Concurrency **1** first (warm 30 / 150 iters), then **4** (warm 15 / 80 iters).
- Latency: client-observed end-to-end until usable return value.
- CPU/RSS: **latency primary**. Rough client WorkingSet after each run; Gateway RSS sampled for remote (~132 MiB before remote load → ~331–358 MiB after). No continuous %CPU sampler — say so plainly.
- Harness: `../src/Graft/benchmarks/PaymentsBench/`

---

## Results — concurrency 1

Warm-up 30 · iterations 150 · errors 0

| Lane | Op | mean ms | p50 | p90 | p99 |
|---|---|---:|---:|---:|---:|
| Direct | BuySubscription | 5.66 | **5.27** | 6.01 | 11.80 |
| Graft in-memory | BuySubscription | 6.24 | 5.70 | 6.52 | 24.70 |
| Graft remote | BuySubscription | 5.73 | 5.58 | 6.27 | 7.94 |
| Direct | MarkMeetingFeePaymentAsPaid | 7.77 | **7.04** | 7.98 | 17.61 |
| Graft in-memory | MarkMeetingFeePaymentAsPaid | 7.79 | 7.13 | 7.89 | 20.67 |
| Graft remote | MarkMeetingFeePaymentAsPaid | 7.83 | 7.16 | 8.25 | 16.03 |

Client WorkingSet after run (rough): direct ~272 MiB · in-memory ~277 MiB · remote client ~80 MiB (work is in `gg`, RSS ~331 MiB after).

---

## Results — concurrency 4

Warm-up 15 · iterations 80 · errors 0

| Lane | Op | mean ms | p50 | p90 | p99 |
|---|---|---:|---:|---:|---:|
| Direct | BuySubscription | 8.21 | **7.34** | 9.85 | 24.84 |
| Graft in-memory | BuySubscription | 8.77 | 7.62 | 12.36 | 21.77 |
| Graft remote | BuySubscription | 18.91 | **19.19** | 20.04 | 21.03 |
| Direct | MarkMeetingFeePaymentAsPaid | 12.41 | 11.96 | 15.25 | 22.21 |
| Graft in-memory | MarkMeetingFeePaymentAsPaid | 10.79 | **10.27** | 14.02 | 16.93 |
| Graft remote | MarkMeetingFeePaymentAsPaid | 35.04 | **28.91** | 47.44 | 138.50 |

Remote p99 Mark spike (138 ms) is real on this run — do not smooth it away.

---

## REST lane

**Not run.** Starting `CompanyName.MyMeetings.API` pulls in auth (`HasPermission` / JWT), all modules, and a much heavier host than the three lanes above. That would not be a fair “same cheap microbench” without a dedicated API harness and test tokens. Revisit later if we dual-path a controller.

---

## Claims allowed / not allowed (speed)

**Allowed**

- On this VM, concurrency 1, loopback: Graft in-memory and remote latency are **within a few percent** of direct `IPaymentsModule` for Buy + Mark.
- Under concurrency 4, **remote Graft is slower** than direct / in-memory on both ops.
- Graft in-memory does **not** show a reproducible speed win over direct.

**Not allowed**

- “Faster than REST/gRPC/tRPC” (REST not measured; gRPC/tRPC N/A).
- Marketing CPU/memory ratios (no steady-state %CPU curve).
- Cross-host / TLS / prod-like numbers (this is raw loopback only).

---

## Raw artifacts (exact paths)

Store:

- `./results/2026-12-05-payments-day1/machine.txt`
- `…/direct-c1.json` · `direct-c4.json`
- `…/graft-inmemory-c1.json` · `graft-inmemory-c4.json`
- `…/graft-remote-c1.json` · `graft-remote-c4.json`
- `…/summary-table.json`
- `…/gg-rss-before-remote.txt` · `gg-rss-after-remote-c1.txt` · `gg-rss-after-remote-c4.txt`

Worktree copy:

- `./results/2026-12-05-payments-day1/` (same JSON + `machine.txt` + `summary-table.json`)
- Harness: `../src/Graft/benchmarks/PaymentsBench/`

---

## Reproduce

```bash
export GRAFT_PAYMENTS_CONNECTION_STRING='Server=127.0.0.1,1445;Database=MyMeetings;User Id=sa;Password=Test@12345;Encrypt=False;TrustServerCertificate=True;'
export GRAFT_PAYMENTS_LOG_LEVEL=Warning
export GRAFTCODE_PROJECT_KEY='<secret>'   # remote lane only

# Stop gg before direct / in-memory; start gg (run-gg-payments.sh) before remote.
dotnet run -c Release --project src/Graft/benchmarks/PaymentsBench -- \
  --lane direct|graft-inmemory|graft-remote \
  --op both --warmup 30 --iterations 150 --concurrency 1 \
  --out /tmp/bench.json
```
