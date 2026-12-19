#!/usr/bin/env bash
# Timed proof pack for Day-14 PHP → Java fixture (not a migration).
set -euo pipefail
export PATH="${HOME}/.local/bin:${PATH}"
export JAVA_HOME="${JAVA_HOME:-/usr/lib/jvm/java-21-openjdk-amd64}"
export HYPERTUBE_PHP_RUNTIME_PATH="${HYPERTUBE_PHP_RUNTIME_PATH:-/opt/php/8.5/lib/libphp.so}"

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
CALLER="${ROOT}/fixtures/java-catalog-caller"
OUT="${ROOT}/../../benchmarks/results"
mkdir -p "$OUT"
"${ROOT}/scripts/prepare-java-inmemory.sh"

cd "$CALLER"
mvn -q -DskipTests compile
mvn -q -DskipTests dependency:build-classpath -Dmdep.outputFile=target/cp.txt
CP="target/classes:$(cat target/cp.txt)"

run_java() {
  java -cp "$CP" caller.CatalogCaller "$@"
}

echo "=== remote smoke ==="
run_java smoke remote | tee "${OUT}/smoke-remote.txt"

echo "=== inmemory smoke ==="
run_java smoke inmemory | tee "${OUT}/smoke-inmemory.txt"

echo "=== timed flips (fresh JVM per mode; 0 source files) ==="
python3 - "$CALLER" "$OUT" "$CP" <<'PY'
import json, os, subprocess, sys, time
caller, out, cp = sys.argv[1], sys.argv[2], sys.argv[3]

def smoke(mode, extra_env=None):
    env = os.environ.copy()
    if extra_env:
        env.update(extra_env)
    t0 = time.perf_counter()
    r = subprocess.run(
        ["java", "-cp", cp, "caller.CatalogCaller", "smoke", mode],
        cwd=caller, env=env, capture_output=True, text=True,
    )
    wall = time.perf_counter() - t0
    ok = r.returncode == 0 and "SMOKE OK" in (r.stdout or "")
    return {"ok": ok, "wallSec": round(wall, 3), "stdoutTail": (r.stdout or "")[-400:], "stderrTail": (r.stderr or "")[-400:]}

mode_a = smoke("inmemory")
flip = smoke("remote")
reverse = smoke("inmemory")
host = smoke("remote", {"GRAFT_HOST": os.environ.get("GRAFT_FLIP_HOST_B", "ws://127.0.0.1:9280/ws")})
payload = {
    "method": "Fresh Maven/Java process per mode; GraftConfig host/module from env/code only; 0 files edited.",
    "modeA_inmemory": mode_a,
    "flip_inmemory_to_remote": {"wallSec": flip["wallSec"], "ok": flip["ok"], "filesTouched": 0, "locTouched": 0},
    "reverse_remote_to_inmemory": {"wallSec": reverse["wallSec"], "ok": reverse["ok"], "filesTouched": 0, "locTouched": 0},
    "host_retarget": {"wallSec": host["wallSec"], "ok": host["ok"], "to": os.environ.get("GRAFT_FLIP_HOST_B", "ws://127.0.0.1:9280/ws"), "filesTouched": 0, "locTouched": 0},
    "restControl": "Config-only REST flip N/A — needs new HTTP host + client base URL.",
}
path = os.path.join(out, "topology-flip.json")
with open(path, "w") as f:
    json.dump(payload, f, indent=2)
    f.write("\n")
print(json.dumps({k: payload[k] for k in payload if k != "modeA_inmemory"}, indent=2))
if not (mode_a["ok"] and flip["ok"] and reverse["ok"] and host["ok"]):
    sys.exit(1)
PY

export BENCH_OUT_DIR="$OUT"
echo "=== graft remote c=1/c=4 ==="
run_java bench remote 1 100
run_java bench remote 4 80
echo "=== graft inmemory c=1 ==="
run_java bench inmemory 1 100
echo "=== REST c=1/c=4 ==="
run_java rest-bench 1 100
run_java rest-bench 4 80

echo "PROOF PACK DONE"
