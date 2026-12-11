# Graft surfaces — Day-2 Online Boutique cart

.NET Receiver → Node Caller over upstream Redis cart store.

## Boundary

| Method | Notes |
|---|---|
| `AddItem(userId, productId, quantity) → bool` | Upstream `ICartStore.AddItemAsync` |
| `EmptyCart(userId) → bool` | Upstream empty |
| `GetCartJson(userId) → string` | Portable JSON (avoid List/map public surface) |
| `GetItemCount(userId) → int` | Sum of quantities |
| `Ping() → bool` | Store ping |

## Run Gateway

```bash
export REDIS_ADDR=127.0.0.1:6379
# optional: export GRAFTCODE_PROJECT_KEY=…
dotnet publish -c Release -o ./CartReceiver/publish ./CartReceiver
./scripts/run-gg-cart.sh
```

Install the Node Graft using the `npm install --registry …` line printed by `gg`.

## Topology

```js
GraftConfig.host = "ws://127.0.0.1:9080/ws"; // or another Gateway
GraftConfig.module = "onlineboutique.graft.cartreceiver";
GraftConfig.stateless = true;
```

Node `host=inmemory` with the .NET DLL works after Hypertube activation via the
docs quick-start sample `HYPERTUBE_KEY` (writes gitignored `hypertube.lic`).
Portal Project Key alone is not a Hypertube license — see SPEED.md.
