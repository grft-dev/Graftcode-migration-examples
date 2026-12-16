#!/usr/bin/env python3
"""REST recommendations control microbench."""

from __future__ import annotations

import json
import os
import statistics
import sys
import time
import urllib.request
from concurrent.futures import ThreadPoolExecutor, as_completed
from datetime import datetime, timezone

BASE = os.environ.get("REST_BASE", "http://127.0.0.1:8090")
CART = ["OLJCESPC7Z", "66VCHSJNUP"]


def percentile(sorted_ms: list[float], p: float) -> float:
    if not sorted_ms:
        return float("nan")
    idx = max(
        0, min(len(sorted_ms) - 1, int((p / 100.0) * len(sorted_ms) + 0.999999) - 1)
    )
    return sorted_ms[idx]


def call_once() -> float:
    body = json.dumps({"user_id": "bench-user", "product_ids": CART}).encode("utf-8")
    request = urllib.request.Request(
        f"{BASE}/recommendations",
        data=body,
        method="POST",
        headers={
            "Content-Type": "application/json",
            "User-Agent": "bench",
            "Connection": "close",
        },
    )
    t0 = time.perf_counter()
    with urllib.request.urlopen(request, timeout=5) as resp:
        resp.read()
    return (time.perf_counter() - t0) * 1000.0


def post_json(path: str, payload: dict) -> None:
    data = json.dumps(payload).encode("utf-8")
    request = urllib.request.Request(
        f"{BASE}{path}",
        data=data,
        method="POST",
        headers={"Content-Type": "application/json", "User-Agent": "bench"},
    )
    with urllib.request.urlopen(request, timeout=5) as resp:
        resp.read()


def main() -> int:
    concurrency = int(sys.argv[1]) if len(sys.argv) > 1 else 1
    iterations = int(sys.argv[2]) if len(sys.argv) > 2 else 200
    warmup = int(sys.argv[3]) if len(sys.argv) > 3 else 20

    post_json("/reset", {"seed": 42})
    post_json("/seed", {"seed": 7})
    for _ in range(warmup):
        call_once()

    samples: list[float] = []
    wall0 = time.perf_counter()
    if concurrency <= 1:
        for _ in range(iterations):
            samples.append(call_once())
    else:
        with ThreadPoolExecutor(max_workers=concurrency) as pool:
            futs = [pool.submit(call_once) for _ in range(iterations)]
            for fut in as_completed(futs):
                samples.append(fut.result())

    wall_ms = (time.perf_counter() - wall0) * 1000.0
    samples.sort()
    payload = {
        "when": datetime.now(timezone.utc).isoformat(),
        "mode": "rest-http",
        "lane": "rest",
        "pair": "Python3→Python3",
        "op": "POST /recommendations",
        "concurrency": concurrency,
        "iterations": len(samples),
        "warmup": warmup,
        "wallMs": wall_ms,
        "p50Ms": percentile(samples, 50),
        "p90Ms": percentile(samples, 90),
        "p95Ms": percentile(samples, 95),
        "p99Ms": percentile(samples, 99),
        "minMs": samples[0],
        "maxMs": samples[-1],
        "meanMs": statistics.fmean(samples),
        "errors": 0,
        "base": BASE,
    }
    text = json.dumps(payload, indent=2)
    print(text)
    out = os.environ.get("BENCH_OUT")
    if out:
        os.makedirs(os.path.dirname(out) or ".", exist_ok=True)
        with open(out, "w", encoding="utf-8") as fh:
            fh.write(text)
        print(f"Wrote {out}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
