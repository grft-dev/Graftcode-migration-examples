# Speed & topology proof — Day-8 petclinic Node BFF (Java → Node)

**Cadence label:** Day-8 / **2026-12-13** (catch-up run measured **2026-12-16** Europe/Warsaw)  
**Machine:** Linux x64, 4× Xeon, ~16 GB RAM — see `benchmarks/results/machine.txt`  
**Gateway:** Graftcode `gg` **1.5.2** · ports 9080/9081 and 9180/9181  
**Workload:** `getOwnerJson` + `getPetIdsCsv` + `petExists(1)` (same shape as REST `/bff/owners/{id}`); warm-up discarded; plaintext loopback  

## Topology flip (required)

| Lane | Result |
|---|---|
| Node Caller `inmemory` → remote | **0.118 s** wall; **0 files / 0 LOC**; both smokes OK |
| Reverse remote → `inmemory` | **1.215 s** wall; **0 files / 0 LOC** |
| Gateway host `:9080` → `:9180` (`GRAFT_HOST`) | **0.124 s** wall; **0 files / 0 LOC** |
| REST config-only flip | **N/A** — needs client base URL / host process |

Raw: [`results/topology-flip.json`](./results/topology-flip.json)

### Cross-language inmemory note

Node → Java JAR inmemory needs docs-sample `HYPERTUBE_KEY` (not Portal Project Key) and `JAVA_HOME`. First activate writes `hypertube.lic` (gitignored). Module path = Receiver JAR.

## Latency microbench (same VM)

| Lane | Conc | N | errors | p50 (ms) | p95 (ms) | p99 (ms) |
|---|---:|---:|---:|---:|---:|---:|
| Graft remote (Node→Java via `gg`) | 1 | 100 | 0 | **0.407** | 1.634 | 2.437 |
| REST control (raw socket → same façade) | 1 | 100 | 0 | **0.365** | 0.769 | 0.884 |
| Graft remote | 4 | 80 | 0 | **1.283** | 3.416 | 6.015 |
| REST control | 4 | 80 | 0 | **1.033** | 1.391 | 1.800 |
| Graft inmemory (Node Hypertube + JAR) | 1 | 100 | 0 | **0.296** | 0.460 | 0.569 |

Raw JSON: `benchmarks/results/` and `src/Graft/benchmarks/results/2026-12-13-petclinic-node-bff/`.

### Ratio framing (marketing)

When the **baseline is slower**, prefer multiples (“~N× as fast”). On **this** fair loopback pack the **REST control is slightly faster**, so do **not** claim a Graft latency win:

| Conc | REST p50 | Graft p50 | Honest framing |
|---:|---:|---:|---|
| 1 | 0.365 ms | 0.407 ms | REST ~**1.1×** as fast as Graft (raw ms above) |
| 4 | 1.033 ms | 1.283 ms | REST ~**1.2×** as fast as Graft |

### HttpClient / fetch artifact (disclosed)

On this VM, Node `http.request` and undici `fetch` measured ~**44 ms** p50 to the same localhost endpoint while `curl` / Python urllib / **raw `net.Socket`** stayed sub-millisecond (same class of artifact as Day-3 JDK HttpClient). The fair REST lane uses **raw sockets**. Do not cite the ~44 ms figure as REST application latency.

## Glue inventory

Include list: [`../src/Graft/glue-include-list.txt`](../src/Graft/glue-include-list.txt) · `results/glue-summary.json`

| Bucket | Files | LOC (`wc -l`) |
|---|---:|---:|
| Graft façade + in-memory store | 2 | 220 |
| REST control host | 1 | 112 |
| **Total counted domain glue** | **3** | **332** |

Path is **additive** beside upstream Spring Cloud WebClient — do not claim fewer total LOC. Node caller harness files are listed in the include list but counted separately from domain glue.

## long → JS hazard

- Public IDs stay `int` (safe as JS `number`).
- `getDemoEpochMillisString()` returns epoch millis as a **string** so Node Callers do not coerce Java `long` via `Number(…)`.
- Do not expose public `long` / `decimal` returns to JS Callers without a string (or bigint) strategy — see docs type-compatibility matrix.
