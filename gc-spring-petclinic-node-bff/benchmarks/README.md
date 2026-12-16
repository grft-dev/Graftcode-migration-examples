# Benchmarks — gc-spring-petclinic-node-bff

Reproduce with Gateway + REST control running on the same machine class. Methodology: Project fair-comparison principle (identical hardware, disclosed workload).

```bash
# Terminal A — Gateway
export JAVA_HOME=/usr/lib/jvm/java-21-openjdk-amd64   # or your JDK 21+
export GRAFTCODE_PROJECT_KEY=…   # optional stable feed
./src/Graft/scripts/run-gg-customers.sh

# Terminal B — REST control
(cd src/Graft/customers-receiver && mvn -q install -DskipTests)
(cd src/Graft/fixtures/rest-control && mvn -q package)
./src/Graft/scripts/run-rest-control.sh

# Caller
cd src/Graft/fixtures/node-bff-caller
# npm install Graft from gg/Vision stdout, then:
node smoke.mjs remote
FLIP_OUT_DIR=../../../benchmarks/results GRAFT_FLIP_HOST_B=ws://127.0.0.1:9180/ws node flip.mjs
BENCH_OUT_DIR=../../../benchmarks/results node bench.mjs 1 100
BENCH_OUT_DIR=../../../benchmarks/results node rest-bench.mjs 1 100
```

See [SPEED.md](./SPEED.md) for measured numbers and fair-lane notes.
