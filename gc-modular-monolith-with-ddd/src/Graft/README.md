# Graft surfaces — Day-1 Payments

Week-1 Graftcode path for this showcase. Public REST for Payments is unchanged.

## Week-1 boundary — Payments

**Receiver:** `PaymentsReceiver/` → `PaymentsReceiverFacade`

| Method | Domain command | Notes |
|---|---|---|
| `BuySubscription(string, string, double, string) → string` | `BuySubscriptionCommand` | Graft `double` → domain `decimal` |
| `PrepareMeetingFeePayment(double, string) → string` | `CreateMeetingFee` + `CreateMeetingFeePayment` | harness helper |
| `MarkMeetingFeePaymentAsPaid(string) → bool` | `MarkMeetingFeePaymentAsPaidCommand` | Guid as string |

Host boots real `PaymentsStartup` (Autofac + SQL + Quartz + SqlStreamStore projectors).

### Run Gateway (stable project feed)

Set secrets in the environment only (never commit them):

```bash
export GRAFT_PAYMENTS_CONNECTION_STRING='Server=127.0.0.1,1445;Database=MyMeetings;User Id=sa;Password=<local-docker-sa-password>;Encrypt=False;TrustServerCertificate=True;'
export GRAFTCODE_PROJECT_KEY='<project-key-from-portal>'   # or GC_PROJECT_KEY

dotnet publish -c Release -o ./PaymentsReceiver/publish ./PaymentsReceiver
./run-gg-payments.sh
# equivalent:
# gg ./PaymentsReceiver/publish/CompanyName.MyMeetings.Graft.PaymentsReceiver.dll \
#   --port 9080 --httpPort 9081 --projectKey "$GRAFTCODE_PROJECT_KEY" \
#   --types CompanyName.MyMeetings.Graft.PaymentsReceiver.PaymentsReceiverFacade \
#   --methods BuySubscription,PrepareMeetingFeePayment,MarkMeetingFeePaymentAsPaid
```

Stable NuGet registry (public URL; Project Key is **not** an install credential):

`https://grft.dev/01a24641-3b24-73f6-aa0c-7b250244b6ba__graftcode`

Caller fixture `fixtures/payments-caller/nuget.config` points at that feed.

Publish includes a `PromoteUnixSqlClient` target — required because Gateway’s .NET host does not probe RID `runtimes/unix/...` assets.

### Topology flip (Caller)

```csharp
// in-memory
GraftConfig.Host = "inmemory";
GraftConfig.Module = "<publish>/CompanyName.MyMeetings.Graft.PaymentsReceiver.dll";

// remote
GraftConfig.Host = "ws://127.0.0.1:9080/ws";
GraftConfig.Module = "companyname.mymeetings.graft.paymentsreceiver";
```

Fixture: `fixtures/payments-caller/`. Benchmarks: `benchmarks/`.

## Out of week-1

- Dual-path inside ASP.NET REST controllers (keep REST public)
- Replacing `IEventsBus` module↔module events
