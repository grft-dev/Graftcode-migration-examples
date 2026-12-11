# Benchmarks — gc-online-boutique

Fair-comparison harness for Day-2 .NET Receiver → Node Caller (Online Boutique cart).

## Reproduce

Prereqs: .NET 10 SDK, Node 22+, Redis, Graftcode Gateway `gg` 1.5.x.

```bash
export REDIS_ADDR=127.0.0.1:6379
export PATH="$HOME/.dotnet:$HOME/.local/bin:$PATH"

# Receiver + Gateway (Vision prints npm install line)
dotnet publish -c Release -o src/Graft/CartReceiver/publish src/Graft/CartReceiver
./src/Graft/scripts/run-gg-cart.sh

# Node Graft caller (registry from gg stdout)
cd src/Graft/fixtures/node-cart-caller
npm install --registry https://grft.dev/<id>__free @graft/nuget-onlineboutique.graft.cartreceiver_<hash>@1.0.0
npm install hypertube-binaries   # needed if probing inmemory
node smoke.mjs remote

# gRPC control
dotnet run -c Release --project ../grpc-cart-host
cd ../grpc-node-control && npm i && node smoke.mjs 127.0.0.1:7070

# Benches
node ../node-cart-caller/bench.mjs 1 100
node bench.mjs 1 100
```

Principle: same Redis, same machine class, same op shape; publish losses too.
