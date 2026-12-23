# Graft glue — Ruby order-pricing → .NET

- Receiver: `OrderPricingReceiver/` (gem `order-pricing`, require `order_pricing`)
- Caller: `fixtures/dotnet-order-caller/` (NuGet Graft)
- REST control: `fixtures/rest-order-control/`
- Host script: `scripts/run-gg-order-pricing.sh`

See folder root [README.md](../../README.md) and fixture notes in [MIGRATION.md](../../MIGRATION.md) (not a migration).
