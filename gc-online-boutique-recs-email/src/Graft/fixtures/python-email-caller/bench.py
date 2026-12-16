#!/usr/bin/env python3
"""Graft Python Caller microbench — list_recommendations_json op."""

from __future__ import annotations

import json
import os
import statistics
import sys
import time
from concurrent.futures import ThreadPoolExecutor, as_completed
from datetime import datetime, timezone

from smoke import _resolve_graft, configure

CART_JSON = json.dumps(["OLJCESPC7Z", "66VCHSJNUP"])


def percentile(sorted_ms: list[float], p: float) -> float:
    if not sorted_ms:
        return float("nan")
    idx = max(
        0, min(len(sorted_ms) - 1, int((p / 100.0) * len(sorted_ms) + 0.999999) - 1)
    )
    return sorted_ms[idx]


def main() -> int:
    mode = (sys.argv[1] if len(sys.argv) > 1 else "remote").lower()
    concurrency = int(sys.argv[2]) if len(sys.argv) > 2 else 1
    iterations = int(sys.argv[3]) if len(sys.argv) > 3 else 200
    warmup = int(sys.argv[4]) if len(sys.argv) > 4 else 20

    GraftConfig, facade, _pkg = _resolve_graft()
    configure(GraftConfig, mode)

    facade.reset_catalog()
    facade.set_seed(7)
    for _ in range(warmup):
        facade.list_recommendations_json("bench-user", CART_JSON)

    samples: list[float] = []
    wall0 = time.perf_counter()

    def one() -> float:
        t0 = time.perf_counter()
        facade.list_recommendations_json("bench-user", CART_JSON)
        return (time.perf_counter() - t0) * 1000.0

    if concurrency <= 1:
        for _ in range(iterations):
            samples.append(one())
    else:
        with ThreadPoolExecutor(max_workers=concurrency) as pool:
            futs = [pool.submit(one) for _ in range(iterations)]
            for fut in as_completed(futs):
                samples.append(fut.result())

    wall_ms = (time.perf_counter() - wall0) * 1000.0
    samples.sort()
    payload = {
        "when": datetime.now(timezone.utc).isoformat(),
        "mode": mode,
        "lane": "graft",
        "pair": "Python3→Python3",
        "op": "list_recommendations_json(user, cartJson)",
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
        "host": GraftConfig.host,
        "module": GraftConfig.module,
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
