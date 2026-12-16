#!/usr/bin/env python3
"""Smoke the REST payments control (stdlib urllib — no deps)."""

from __future__ import annotations

import json
import os
import sys
import urllib.error
import urllib.request

BASE = os.environ.get("REST_BASE", "http://127.0.0.1:8090")


def call(method: str, path: str, body: dict | None = None) -> dict | str:
    data = None if body is None else json.dumps(body).encode("utf-8")
    req = urllib.request.Request(
        f"{BASE}{path}",
        data=data,
        method=method,
        headers={"Content-Type": "application/json", "User-Agent": "smoke"},
    )
    with urllib.request.urlopen(req, timeout=10) as resp:
        raw = resp.read().decode("utf-8")
        return json.loads(raw) if raw else {}


def main() -> int:
    ping = call("GET", "/api/v1/payments/ping")
    print(f"Ping => {ping}")
    if ping.get("ping") != "payments-ok":
        print("SMOKE FAIL: ping", file=sys.stderr)
        return 1

    call("POST", "/api/v1/payments/reset", {})
    sub = call(
        "POST",
        "/api/v1/payments/subscriptions/buy",
        {
            "subscriptionTypeCode": "Month",
            "countryCode": "PL",
            "value": 60.0,
            "currency": "PLN",
        },
    )
    print(f"BuySubscription => {sub['id']}")
    got = call("GET", f"/api/v1/payments/subscriptions/{sub['id']}")
    if got.get("value") != 60.0:
        print("SMOKE FAIL: subscription mismatch", file=sys.stderr)
        return 1

    fee = call(
        "POST",
        "/api/v1/payments/meeting-fees/prepare",
        {"feeValue": 100.0, "currency": "PLN"},
    )
    print(f"PrepareMeetingFeePayment => {fee['id']}")
    paid = call("POST", f"/api/v1/payments/meeting-fees/{fee['id']}/mark-paid", {})
    print(f"MarkMeetingFeePaymentAsPaid => {paid['status']}")
    if paid.get("status") != "Paid":
        print("SMOKE FAIL: mark paid", file=sys.stderr)
        return 1

    print("SMOKE OK")
    return 0


if __name__ == "__main__":
    try:
        raise SystemExit(main())
    except urllib.error.URLError as exc:
        print(f"REST control unreachable at {BASE}: {exc}", file=sys.stderr)
        raise SystemExit(1) from exc
