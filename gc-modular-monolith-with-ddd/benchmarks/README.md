# Benchmarks — Day-1 Payments

Fair runtime microbench on one cloud VM (same SQL, same Graft package).

**Honesty first:** Graft did **not** beat direct in-process `IPaymentsModule`. At concurrency 1 (loopback) Graft in-memory and remote were about as fast as direct. At concurrency 4, **remote Graft was slower** (~2.5–3× p50).

Full write-up: [SPEED.md](./SPEED.md)  
Raw JSON: [results/2026-12-05-payments-day1/](./results/2026-12-05-payments-day1/)  
Harness: [../src/Graft/benchmarks/PaymentsBench/](../src/Graft/benchmarks/PaymentsBench/)

## Lanes

1. Direct `IPaymentsModule` (baseline)
2. Graft in-memory
3. Graft remote (`ws://` Gateway)
4. HTTP REST — **skipped** (full API + JWT too heavy for this microbench)

## Reproduce

```bash
export GRAFT_PAYMENTS_CONNECTION_STRING='...'   # required
export GRAFT_PAYMENTS_LOG_LEVEL=Warning
# Stop Gateway before direct / in-memory; start it before remote.
dotnet run -c Release --project ../src/Graft/benchmarks/PaymentsBench -- \
  --lane direct|graft-inmemory|graft-remote \
  --op both --warmup 30 --iterations 150 --concurrency 1 \
  --out /tmp/bench.json
```
