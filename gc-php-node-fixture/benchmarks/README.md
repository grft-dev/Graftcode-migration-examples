# Benchmarks — gc-php-node-fixture

Fair same-VM comparison of **Graft (Node→PHP)** vs **REST** over the same
`CatalogQuoteReceiver` façade.

- Method + numbers: [SPEED.md](./SPEED.md)
- Raw: [results/](./results/)
- Principles: Project fair-comparison (same workload, machine, auth floor)

Do not cite Node `fetch`/`http.request` ~44 ms localhost figures as REST app
latency — the fair lane uses raw sockets.
