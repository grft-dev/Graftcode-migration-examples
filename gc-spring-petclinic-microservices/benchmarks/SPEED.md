# Speed & topology proof — Day-3 petclinic (Java → Java)

**Cadence label:** Day-3 / **2026-12-08** (catch-up run measured **2026-12-09** Europe/Warsaw)  
**Machine:** Linux x64, 4× Xeon, ~16 GB RAM — see `src/Graft/benchmarks/results/2026-12-08-petclinic-day3/machine.txt`  
**Gateway:** Graftcode `gg` **1.5.2** · ports 9080/9081 and 9180/9181  
**Workload:** Aggregate `getOwnerJson` + `getPetIdsCsv` + `getVisitsJsonForPets` (same shape as REST `/aggregate/owners/{id}`); warm-up discarded; plaintext loopback  

## Topology flip (required)

| Lane | Result |
|---|---|
| Java Caller Gateway host `:9080` → `:9180` | **11.185 ms** wall; **0 files / 0 LOC**; both smokes OK |
| Java `host=inmemory` → remote | **4.613 ms** wall; **0 files / 0 LOC**; verified remote (stop `gg` → WebSocket fail) |
| REST config-only flip | **N/A** — needs client base URL / host process (not config-only) |

Raw: [`../src/Graft/benchmarks/results/2026-12-08-petclinic-day3/topology-flip-host.json`](../src/Graft/benchmarks/results/2026-12-08-petclinic-day3/topology-flip-host.json) · [`topology-flip-inmemory-remote.json`](../src/Graft/benchmarks/results/2026-12-08-petclinic-day3/topology-flip-inmemory-remote.json)

### Java 21 inmemory note

JVM inmemory on Java 21+ needs Receiver classes on the **startup classpath** (no dynamic module load). Stage with `src/Graft/scripts/stage-inmemory-modules.sh`, then include exploded `resources/maven/...` + Receiver JARs on `-cp`.

## Latency microbench (same VM)

| Lane | Conc | N | errors | p50 (ms) | p95 (ms) | p99 (ms) |
|---|---:|---:|---:|---:|---:|---:|
| Graft remote (Java→Java via `gg`) | 1 | 100 | 0 | **1.056** | 5.935 | 7.699 |
| REST control (blocking HTTP → same façades) | 1 | 100 | 0 | **0.271** | 0.759 | 3.109 |
| Graft remote | 4 | 80 | 0 | **5.316** | 19.047 | 27.805 |
| REST control | 4 | 80 | 0 | **0.876** | 2.890 | 4.406 |

Raw JSON: `src/Graft/benchmarks/results/2026-12-08-petclinic-day3/` and copies under `benchmarks/graftcode/` + `benchmarks/baseline/`.

### Ratio framing (marketing)

When the **baseline is slower**, prefer multiples (“~N× as fast”). On **this** loopback pack the **REST control is faster**, so do **not** claim a Graft latency win:

| Conc | REST p50 | Graft p50 | Honest framing |
|---:|---:|---:|---|
| 1 | 0.271 ms | 1.056 ms | REST ~**3.9×** as fast as Graft (raw ms above) |
| 4 | 0.876 ms | 5.316 ms | REST ~**6.1×** as fast as Graft |

### HttpClient artifact (disclosed)

On this VM, `java.net.http.HttpClient`, `HttpURLConnection`, and Apache HttpClient 5 all measured ~**44 ms** p50 to the same localhost endpoint while `curl` / Python urllib / **blocking sockets** stayed sub-millisecond. The fair REST lane uses **blocking HTTP/1.1 sockets** (`BlockingHttp.java`). Do not cite the ~44 ms figure as REST application latency.

## Glue inventory

Include list: [`../src/Graft/glue-include-list.txt`](../src/Graft/glue-include-list.txt) · `glue-summary.json`

| Bucket | Files | LOC (`wc -l`) |
|---|---:|---:|
| Graft façades + in-memory stores | 4 | 369 |
| REST control host | 1 | 145 |
| **Total counted glue** | **5** | **514** |

Path is **additive** beside upstream Spring Cloud WebClient — do not claim fewer total LOC.
