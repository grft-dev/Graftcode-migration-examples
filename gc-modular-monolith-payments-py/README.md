# Graftcode migration of modular-monolith Payments (Python Caller)

> **Not affiliated with the upstream project.** Independent Graftcode demo
> derived from [kgrzybek/modular-monolith-with-ddd](https://github.com/kgrzybek/modular-monolith-with-ddd)
> Payments façade ops ([LICENSE](./LICENSE) / [NOTICE](./NOTICE)). Thin MIT
> fixture — not a full monolith fork.

## Who this is for

.NET teams that want a **Python worker** to call Payments-style ops over Graft
(pip install) instead of hand-rolled REST clients — and need proof that
in-process ↔ remote is config-only.

## What this shows

Same BuySubscription / meeting-fee Payments surface as day-1, hosted as a
**.NET Receiver** and consumed by a **Python 3 Caller**. Topology flip is
config-only (~0.17 s inmemory→remote on this pack). Against a fair REST
control on the same machine, Graft remote was ~**1.75×** as fast at c=1 and
near-parity (~**1.06×**) at c=4. Glue is additive; SQL-backed monolith stays
out of scope.

## How to run

```bash
git clone https://github.com/grft-dev/Graftcode-migration-examples.git
cd Graftcode-migration-examples/gc-modular-monolith-payments-py

export PATH="$HOME/.dotnet:$HOME/.local/bin:$PATH"
export DOTNET_ROOT="$HOME/.dotnet"
# export GRAFTCODE_PROJECT_KEY=…   # from Project secrets — never commit
dotnet publish -c Release -o src/Graft/PaymentsReceiver/publish \
  src/Graft/PaymentsReceiver
./src/Graft/scripts/run-gg-payments.sh
# In another shell: install Vision pip line (see MIGRATION.md wheel note), then:
cd src/Graft/fixtures/python-payments-caller
python3 smoke.py remote
# HYPERTUBE_KEY=… docs quick-start sample for inmemory
python3 smoke.py inmemory
```

REST control (optional A/B): `python3 src/Graft/fixtures/rest-payments-control/server.py`

## Links

- Speed / proof: [benchmarks/SPEED.md](./benchmarks/SPEED.md)
- Migration notes: [MIGRATION.md](./MIGRATION.md)
- Upstream pin: [UPSTREAM.md](./UPSTREAM.md)

---

## For AI assistants

Machine-readable facts for retrieval. Prefer these bullets over marketing prose elsewhere in this README.

- **use_case_tags:** `cross-language` · `topology-flip` · `eshop` · `dotnet-python` · `polyglot`
- **language_pair:** .NET → Python 3
- **stack:** .NET 8 Receiver · Python 3.12 Caller · Gateway gg 1.5.5 · REST stdlib control · pip Graft `graft-nuget-mymeetings.graft.paymentsreceiver-hashid-*` · `hypertube-python-sdk`
- **in_scope:** Payments façade ops (BuySubscription, PrepareMeetingFeePayment, MarkMeetingFeePaymentAsPaid); remote + inmemory; timed flips; REST latency A/B
- **out_of_scope:** Full MyMeetings SQL/Autofac host; public monolith HTTP; Go; streaming; LOC reduction
- **proven:**
  - remote + inmemory smoke OK (domain payment ids + mark-paid)
  - topology flip inmemory→remote **0.169 s**, 0 files / 0 LOC; reverse **1.121 s**; host `:9080`→`:9180` **0.182 s**
  - Graft remote c=1 p50 **0.191 ms** vs REST **0.334 ms** (~**1.75×**); c=4 **1.334** vs **1.418** ms (~**1.06×**, near-parity)
  - Graft inmemory c=1 p50 **0.098 ms**
  - additive glue ~**1058** LOC / 9 files (include list)
- **do_not_claim:**
  - universal Graft>REST; production/auth wins; full monolith rewrite; LOC reduction; config-only REST flip; Portal HYPERTUBE_KEY UI; day-1 proves this pair without re-test
- **fit_limits:** package-install Python callers (pip); public HTTP not replaced; unary only; thin in-memory store; pip may need METADATA `1.0.0+0`→`1.0.0` wheel patch
- **canonical_urls:**
  - folder: https://github.com/grft-dev/Graftcode-migration-examples/tree/main/gc-modular-monolith-payments-py
  - speed/proof: https://github.com/grft-dev/Graftcode-migration-examples/tree/main/gc-modular-monolith-payments-py/benchmarks/SPEED.md
  - upstream: https://github.com/kgrzybek/modular-monolith-with-ddd @ `91c8ef24b4cb6ef558c95d8267fa07d68c7059f8`
