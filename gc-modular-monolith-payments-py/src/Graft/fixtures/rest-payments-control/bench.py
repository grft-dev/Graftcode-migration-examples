#!/usr/bin/env python3
"""REST control microbench — BuySubscription cycle vs Graft lane."""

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


def post_buy() -> None:
    body = json.dumps(
        {
            "subscriptionTypeCode": "Month",
            "countryCode": "PL",
            "value": 60.0,
            "currency": "PLN",
        }
    ).encode("utf-8")
    req = urllib.request.Request(
        f"{BASE}/api/v1/payments/subscriptions/buy",
        data=body,
        method="POST",
        headers={"Content-Type": "application/json", "User-Agent": "bench"},
    )
    with urllib.request.urlopen(req, timeout=10) as resp:
        resp.read()


def percentile(sorted_ms: list[float], p: float) -> float:
    if not sorted_ms:
        return float("nan")
    idx = max(0, min(len(sorted_ms) - 1, int((p / 100.0) * len(sorted_ms) + 0.999999) - 1))
    return sorted_ms[idx]


def main() -> int:
    concurrency = int(sys.argv[1]) if len(sys.argv) > 1 else 1
    iterations = int(sys.argv[2]) if len(sys.argv) > 2 else 200
    warmup = int(sys.argv[3]) if len(sys.argv) > 3 else 20

    # reset + warm
    req = urllib.request.Request(
        f"{BASE}/api/v1/payments/reset",
        data=b"{}",
        method="POST",
        headers={"Content-Type": "application/json", "User-Agent": "bench"},
    )
    with urllib.request.urlopen(req, timeout=10) as resp:
        resp.read()

    for _ in range(warmup):
        post_buy()

    samples: list[float] = []
    wall0 = time.perf_counter()

    if concurrency <= 1:
        for _ in range(iterations):
            t0 = time.perf_counter()
            post_buy()
            samples.append((time.perf_counter() - t0) * 1000.0)
    else:
        remaining = iterations

        def one() -> float:
            nonlocal remaining
            t0 = time.perf_counter()
            post_buy()
            return (time.perf_counter() - t0) * 1000.0

        with ThreadPoolExecutor(max_workers=concurrency) as pool:
            futs = [pool.submit(one) for _ in range(iterations)]
            for fut in as_completed(futs):
                samples.append(fut.result())
                remaining -= 1

    wall_ms = (time.perf_counter() - wall0) * 1000.0
    samples.sort()
    payload = {
        "when": datetime.now(timezone.utc).isoformat(),
        "lane": "rest-http",
        "pair": ".NET→Python (REST control)",
        "op": "POST /subscriptions/buy Month/PL/60/PLN",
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
