#!/usr/bin/env python3
"""Topology flip stopwatch (Day-9 / day-2+ requirement).

Protocol:
1. Mode A (inmemory) smoke — Python Receiver loaded into Python Hypertube.
2. Stopwatch: flip to Mode B (remote) — config/env only, 0 files.
3. Reverse remote→inmemory.
4. Optional Gateway host retarget when GRAFT_FLIP_HOST_B set.
"""

from __future__ import annotations

import json
import os
import platform
import subprocess
import sys
import time
from datetime import datetime, timezone
from pathlib import Path

HERE = Path(__file__).resolve().parent
OUT_DIR = Path(
    os.environ.get(
        "FLIP_OUT_DIR",
        str(HERE.parents[3] / "benchmarks" / "results"),
    )
)


def run_smoke(mode: str, env_extra: dict | None = None) -> dict:
    env = {**os.environ, **(env_extra or {})}
    proc = subprocess.run(
        [sys.executable, str(HERE / "smoke.py"), mode],
        cwd=str(HERE),
        env=env,
        capture_output=True,
        text=True,
        check=False,
    )
    return {
        "mode": mode,
        "status": proc.returncode,
        "stdout": proc.stdout,
        "stderr": proc.stderr,
        "ok": proc.returncode == 0 and "SMOKE OK" in (proc.stdout or ""),
    }


def main() -> int:
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    machine = {
        "platform": platform.platform(),
        "arch": platform.machine(),
        "python": platform.python_version(),
        "cpus": os.cpu_count(),
    }

    print("=== Mode A (inmemory) baseline smoke ===")
    t_a0 = time.perf_counter()
    mode_a = run_smoke("inmemory")
    mode_a_ms = (time.perf_counter() - t_a0) * 1000.0
    print(mode_a["stdout"])
    if mode_a["stderr"]:
        print(mode_a["stderr"], file=sys.stderr)

    print("=== Flip stopwatch: inmemory → remote ===")
    flip_start = time.perf_counter()
    mode_b = run_smoke("remote")
    flip_ms = (time.perf_counter() - flip_start) * 1000.0
    print(mode_b["stdout"])
    if mode_b["stderr"]:
        print(mode_b["stderr"], file=sys.stderr)

    print("=== Reverse flip: remote → inmemory ===")
    rev_start = time.perf_counter()
    reverse = run_smoke("inmemory")
    reverse_ms = (time.perf_counter() - rev_start) * 1000.0
    print(reverse["stdout"])
    if reverse["stderr"]:
        print(reverse["stderr"], file=sys.stderr)

    host_retarget = None
    if os.environ.get("GRAFT_FLIP_HOST_B"):
        print("=== Gateway host retarget flip ===")
        hr_start = time.perf_counter()
        hr = run_smoke("remote", {"GRAFT_HOST": os.environ["GRAFT_FLIP_HOST_B"]})
        host_retarget = {
            "wallMs": round((time.perf_counter() - hr_start) * 1000.0),
            "wallSec": round(time.perf_counter() - hr_start, 3),
            "from": os.environ.get("GRAFT_HOST", "ws://127.0.0.1:9080/ws"),
            "to": os.environ["GRAFT_FLIP_HOST_B"],
            "ok": hr["ok"],
            "filesTouched": 0,
            "locTouched": 0,
        }
        print(hr["stdout"])
        if hr["stderr"]:
            print(hr["stderr"], file=sys.stderr)

    result = {
        "when": datetime.now(timezone.utc).isoformat(),
        "pair": "Python3→Python3",
        "machine": machine,
        "modeA": {
            "ok": mode_a["ok"],
            "wallMs": round(mode_a_ms),
            "note": (
                "inmemory Python RecommendationReceiver from Python Caller "
                "(Hypertube + hypertube-python-sdk)"
            ),
        },
        "flip": {
            "wallMs": round(flip_ms),
            "wallSec": round(flip_ms / 1000.0, 3),
            "filesTouched": 0,
            "locTouched": 0,
            "method": (
                "Config-only GraftConfig.host retarget (inmemory→ws://…) "
                "via separate smoke processes; 0 source edits."
            ),
            "ok": mode_b["ok"],
        },
        "reverse": {
            "wallMs": round(reverse_ms),
            "wallSec": round(reverse_ms / 1000.0, 3),
            "ok": reverse["ok"],
            "filesTouched": 0,
            "locTouched": 0,
        },
        "modeB": {
            "ok": mode_b["ok"],
            "host": os.environ.get("GRAFT_HOST", "ws://127.0.0.1:9080/ws"),
        },
        "hostRetarget": host_retarget,
        "restControl": {
            "status": (
                "Config-only in-process↔remote flip N/A for REST — "
                "needs new HTTP host + client base URL (see MIGRATION.md)."
            ),
        },
        "grpcControl": {
            "status": (
                "Config-only flip N/A for Boutique gRPC — needs stubs + "
                "productcatalog addr + new host (deferred; REST lane used)."
            ),
        },
    }

    out_file = OUT_DIR / "topology-flip.json"
    out_file.write_text(json.dumps(result, indent=2) + "\n", encoding="utf-8")
    print(f"Wrote {out_file}")
    print(
        f"FLIP inmemory→remote wallSec={result['flip']['wallSec']} "
        f"files=0 loc=0 ok={mode_b['ok']}"
    )

    if not (mode_a["ok"] and mode_b["ok"] and reverse["ok"]):
        return 1
    if host_retarget is not None and not host_retarget["ok"]:
        return 1
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
