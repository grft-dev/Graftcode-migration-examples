#!/usr/bin/env python3
"""Minimal REST payments control — same ops as PaymentsReceiverFacade.

In-memory only (no SQL). Fair HTTP lane against the Graft Python Caller.
"""

from __future__ import annotations

import json
import threading
import uuid
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from typing import Any
from urllib.parse import urlparse

_lock = threading.RLock()
_subscriptions: dict[str, dict[str, Any]] = {}
_meeting_fees: dict[str, dict[str, Any]] = {}
_ALLOWED = {
    ("Month", "PL", "PLN"),
    ("Month", "US", "USD"),
}


def _reset() -> None:
    with _lock:
        _subscriptions.clear()
        _meeting_fees.clear()


def _buy(body: dict[str, Any]) -> dict[str, Any]:
    plan = (
        str(body.get("subscriptionTypeCode", "")),
        str(body.get("countryCode", "")),
        str(body.get("currency", "")),
    )
    value = float(body.get("value", 0))
    if plan not in _ALLOWED:
        raise ValueError(f"Unknown price-list plan: {plan}")
    if value <= 0:
        raise ValueError("value must be > 0")
    payment_id = str(uuid.uuid4())
    row = {
        "id": payment_id,
        "subscriptionTypeCode": plan[0],
        "countryCode": plan[1],
        "value": value,
        "currency": plan[2],
        "status": "WaitingForPayment",
    }
    with _lock:
        _subscriptions[payment_id] = row
    return row


def _prepare_fee(body: dict[str, Any]) -> dict[str, Any]:
    fee_value = float(body.get("feeValue", 0))
    currency = str(body.get("currency", ""))
    if fee_value <= 0:
        raise ValueError("feeValue must be > 0")
    if not currency:
        raise ValueError("currency required")
    payment_id = str(uuid.uuid4())
    row = {
        "id": payment_id,
        "feeValue": fee_value,
        "currency": currency,
        "status": "WaitingForPayment",
    }
    with _lock:
        _meeting_fees[payment_id] = row
    return row


def _mark_paid(payment_id: str) -> dict[str, Any]:
    try:
        uuid.UUID(payment_id)
    except ValueError as exc:
        raise ValueError("meetingFeePaymentId must be a Guid string") from exc
    with _lock:
        row = _meeting_fees.get(payment_id)
        if row is None:
            raise KeyError(payment_id)
        row = {**row, "status": "Paid"}
        _meeting_fees[payment_id] = row
        return row


class Handler(BaseHTTPRequestHandler):
    protocol_version = "HTTP/1.1"

    def log_message(self, fmt: str, *args: Any) -> None:  # quieter bench runs
        if "bench" not in (self.headers.get("User-Agent") or ""):
            super().log_message(fmt, *args)

    def _json(self, code: int, payload: Any) -> None:
        raw = json.dumps(payload).encode("utf-8")
        self.send_response(code)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(raw)))
        self.end_headers()
        self.wfile.write(raw)

    def _read_json(self) -> dict[str, Any]:
        length = int(self.headers.get("Content-Length") or "0")
        raw = self.rfile.read(length) if length else b"{}"
        return json.loads(raw.decode("utf-8") or "{}")

    def do_GET(self) -> None:  # noqa: N802
        path = urlparse(self.path).path
        if path == "/health":
            self._json(200, {"status": "ok"})
            return
        if path == "/api/v1/payments/ping":
            self._json(200, {"ping": "payments-ok"})
            return
        if path.startswith("/api/v1/payments/subscriptions/"):
            payment_id = path.rsplit("/", 1)[-1]
            with _lock:
                row = _subscriptions.get(payment_id)
            if row is None:
                self._json(404, {"error": "not found"})
            else:
                self._json(200, row)
            return
        if path.startswith("/api/v1/payments/meeting-fees/"):
            payment_id = path.rsplit("/", 1)[-1]
            with _lock:
                row = _meeting_fees.get(payment_id)
            if row is None:
                self._json(404, {"error": "not found"})
            else:
                self._json(200, row)
            return
        self._json(404, {"error": "not found"})

    def do_POST(self) -> None:  # noqa: N802
        path = urlparse(self.path).path
        try:
            if path == "/api/v1/payments/reset":
                _reset()
                self._json(200, {"ok": True})
                return
            body = self._read_json()
            if path == "/api/v1/payments/subscriptions/buy":
                self._json(201, _buy(body))
                return
            if path == "/api/v1/payments/meeting-fees/prepare":
                self._json(201, _prepare_fee(body))
                return
            if path.startswith("/api/v1/payments/meeting-fees/") and path.endswith(
                "/mark-paid"
            ):
                payment_id = path.split("/")[-2]
                self._json(200, _mark_paid(payment_id))
                return
            self._json(404, {"error": "not found"})
        except KeyError:
            self._json(404, {"error": "not found"})
        except ValueError as exc:
            self._json(400, {"error": str(exc)})
        except Exception as exc:  # noqa: BLE001
            self._json(500, {"error": str(exc)})


def main() -> None:
    host = "127.0.0.1"
    port = int(__import__("os").environ.get("REST_PORT", "8090"))
    server = ThreadingHTTPServer((host, port), Handler)
    print(f"REST payments control on http://{host}:{port}", flush=True)
    server.serve_forever()


if __name__ == "__main__":
    main()
