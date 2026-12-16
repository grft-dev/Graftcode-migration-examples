# Benchmarks — `gc-ruby-dotnet-fixture`

Fair-comparison harness for Ruby → .NET day-11 fixture.

## Reproduce

1. Host Ruby Receiver: `./src/Graft/scripts/run-gg-order-pricing.sh` (needs `GRAFTCODE_PROJECT_KEY`, `HYPERTUBE_RUBY_RUNTIME_PATH`).
2. REST control: `ruby src/Graft/fixtures/rest-order-control/server.rb`
3. Graft lane: `dotnet run -c Release --project src/Graft/fixtures/dotnet-order-caller -- bench remote 1 200 20`
4. REST lane: `BENCH_OUT=… ruby src/Graft/fixtures/rest-order-control/bench.rb 1 200 20`
5. Flip: `dotnet run -c Release --project … -- flip` (optional `GRAFT_FLIP_HOST_B=ws://127.0.0.1:9180/ws`)

Same machine for Graft and REST. See [SPEED.md](./SPEED.md) and Project [fair-comparison](https://github.com/grft-dev) principle in the Project store.
