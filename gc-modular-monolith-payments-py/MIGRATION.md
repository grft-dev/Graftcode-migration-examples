# Migration notes — `gc-modular-monolith-payments-py`

## What this is

Surgical **.NET → Python 3** showcase for matrix **day 7**. Reuses the
**Payments façade ops** from day-1
[`gc-modular-monolith-with-ddd`](../gc-modular-monolith-with-ddd/)
(`BuySubscription`, `PrepareMeetingFeePayment`, `MarkMeetingFeePaymentAsPaid`)
as a **thin MIT fixture** with an in-process store — not a second full fork of
the SQL/Autofac monolith (too heavy for the polyglot pip path).

Upstream inspiration: [kgrzybek/modular-monolith-with-ddd](https://github.com/kgrzybek/modular-monolith-with-ddd) @ `91c8ef24…` (MIT).

## In scope

- .NET `PaymentsReceiverFacade` hosted by `gg`
- Python Caller via pip Graft (`graft-nuget-mymeetings.graft.paymentsreceiver-hashid-*`)
- Remote + inmemory Hypertube smoke
- Timed topology flips (inmemory↔remote + Gateway host retarget)
- REST HTTP control with the same buy/prepare/mark semantics

## Out of scope

- Full MyMeetings SQL Server / Autofac / Quartz / price-list projectors
- Public browser HTTP for the monolith API
- Go / streaming
- LOC reduction (path is additive)

## Pip install caveat (product note)

Vision prints:

```bash
pip install --extra-index-url https://grft.dev/simple/<project>__graftcode \
  graft-nuget-mymeetings.graft.paymentsreceiver-hashid-<hash>==1.0.0
```

pip 24 may **discard** the wheel when METADATA `Version: 1.0.0+0` disagrees with
the filename `…-1.0.0-…`. Workaround used in this pack:

1. Download the wheel with `pip`'s `PipSession` (plain curl often 404s).
2. Rewrite dist-info dir + `Version:` to `1.0.0`.
3. `pip install --user` the fixed wheel (pulls `hypertube-python-sdk`).

Helper: [`src/Graft/scripts/install-pip-graft.sh`](./src/Graft/scripts/install-pip-graft.sh).

## Topology flip vs REST

| Path | Config-only flip? |
|---|---|
| Graft | **Yes** — `GraftConfig.host` / `module` only |
| REST | **N/A** — new host process + base URL |

## Generated Python surface

.NET PascalCase methods become **snake_case** on the Python Graft
(`BuySubscription` → `buy_subscription`). Façade lives under
`…my_meetings.graft.payments_receiver.payments_receiver_facade`.
