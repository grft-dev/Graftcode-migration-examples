# Graft path — currencyservice (Node → .NET)

| Piece | Path |
|---|---|
| Receiver | [`CurrencyReceiver/`](./CurrencyReceiver/) |
| Domain + rates | [`domain/`](./domain/) |
| .NET caller | [`fixtures/dotnet-currency-caller/`](./fixtures/dotnet-currency-caller/) |
| gRPC control | [`fixtures/grpc-currency-control/`](./fixtures/grpc-currency-control/) |
| REST control | [`fixtures/rest-currency-control/`](./fixtures/rest-currency-control/) |
| Host script | [`scripts/run-gg-currency.sh`](./scripts/run-gg-currency.sh) |

NuGet package id is printed by Vision/`gg` (stable Project Key feed preferred). Example from this attempt: `graft.npm.currency-receiver_s8s04h`.
