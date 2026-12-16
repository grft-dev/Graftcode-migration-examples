#!/usr/bin/env python3
"""Smoke against REST recommendations control."""

from __future__ import annotations

import json
import os
import sys
import urllib.error
import urllib.request

BASE = os.environ.get("REST_BASE", "http://127.0.0.1:8090")


def req(method: str, path: str, body: dict | None = None) -> dict:
    data = None if body is None else json.dumps(body).encode("utf-8")
    request = urllib.request.Request(
        f"{BASE}{path}",
        data=data,
        method=method,
        headers={"Content-Type": "application/json", "User-Agent": "smoke"},
    )
    with urllib.request.urlopen(request, timeout=5) as resp:
        return json.loads(resp.read().decode("utf-8"))


def main() -> int:
    ping = req("GET", "/ping")
    print(f"Ping => {ping}")
    if ping.get("ping") != "recs-receiver-ok":
        raise SystemExit(f"SMOKE FAIL: {ping}")

    req("POST", "/reset", {"seed": 42})
    req("POST", "/seed", {"seed": 7})
    count = req("GET", "/catalog/count")
    print(f"CatalogCount => {count}")
    if int(count.get("count", 0)) < 5:
        raise SystemExit("SMOKE FAIL: catalog too small")

    cart = ["OLJCESPC7Z", "66VCHSJNUP"]
    recs = req(
        "POST",
        "/recommendations",
        {"user_id": "email-user-1", "product_ids": cart},
    )
    print(f"Recommendations => {recs}")
    ids = recs.get("product_ids") or []
    if not ids:
        raise SystemExit("SMOKE FAIL: empty recommendations")
    for pid in ids:
        if pid in cart:
            raise SystemExit(f"SMOKE FAIL: cart leak {pid}")

    print("SMOKE OK")
    return 0


if __name__ == "__main__":
    try:
        raise SystemExit(main())
    except urllib.error.URLError as exc:
        print(exc, file=sys.stderr)
        raise SystemExit(1) from exc
