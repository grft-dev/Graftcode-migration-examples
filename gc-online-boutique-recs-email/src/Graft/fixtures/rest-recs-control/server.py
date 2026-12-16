#!/usr/bin/env python3
"""Minimal REST recommendations control — same ops as RecommendationReceiver.

In-memory catalog (Boutique-style SKUs). Fair HTTP lane against the Graft
Python Caller. Import side-effect: catalog seeds at module import.
"""

from __future__ import annotations

import json
import random
import threading
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from typing import Any
from urllib.parse import urlparse

_SEED_PRODUCT_IDS: tuple[str, ...] = (
    "OLJCESPC7Z",
    "66VCHSJNUP",
    "1YMWWN1N4O",
    "L9ECAV7KIM",
    "2ZYFJ3GM2N",
    "0PUK6V6EV0",
    "LS4PSXUNUM",
    "9SIQT8TOJO",
    "6E92ZMYYFZ",
)

_lock = threading.RLock()
_product_ids: list[str] = []
_rng = random.Random(42)
_max_responses = 5


def _reset(seed: int = 42) -> None:
    global _product_ids, _rng
    with _lock:
        _product_ids = list(_SEED_PRODUCT_IDS)
        _rng = random.Random(seed)


def _set_seed(seed: int) -> None:
    global _rng
    with _lock:
        _rng = random.Random(seed)


def _list_recs(user_id: str, cart_ids: list[str]) -> dict[str, Any]:
    _ = user_id
    cart_set = {str(x) for x in cart_ids}
    with _lock:
        filtered = [pid for pid in _product_ids if pid not in cart_set]
        n = min(_max_responses, len(filtered))
        picked = _rng.sample(filtered, n) if n > 0 else []
    return {"product_ids": picked, "count": len(picked)}


# Import-time seed (same discipline story as Receiver `_catalog_store`).
_reset(42)


class Handler(BaseHTTPRequestHandler):
    protocol_version = "HTTP/1.1"

    def log_message(self, fmt: str, *args: Any) -> None:
        if "bench" not in (self.headers.get("User-Agent") or ""):
            super().log_message(fmt, *args)

    def _json(self, code: int, payload: Any) -> None:
        raw = json.dumps(payload).encode("utf-8")
        self.send_response(code)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(raw)))
        self.send_header("Connection", "close")
        self.end_headers()
        self.wfile.write(raw)

    def _read_json(self) -> dict[str, Any]:
        length = int(self.headers.get("Content-Length") or "0")
        if length <= 0:
            return {}
        return json.loads(self.rfile.read(length).decode("utf-8"))

    def do_GET(self) -> None:  # noqa: N802
        path = urlparse(self.path).path
        if path == "/ping":
            self._json(200, {"ok": True, "ping": "recs-receiver-ok"})
            return
        if path == "/catalog":
            with _lock:
                ids = list(_product_ids)
            self._json(200, {"product_ids": ids, "count": len(ids)})
            return
        if path == "/catalog/count":
            with _lock:
                n = len(_product_ids)
            self._json(200, {"count": n})
            return
        self._json(404, {"error": "not found"})

    def do_POST(self) -> None:  # noqa: N802
        path = urlparse(self.path).path
        try:
            body = self._read_json()
        except json.JSONDecodeError:
            self._json(400, {"error": "invalid json"})
            return

        if path == "/reset":
            _reset(int(body.get("seed", 42)))
            self._json(200, {"ok": True})
            return
        if path == "/seed":
            _set_seed(int(body.get("seed", 42)))
            self._json(200, {"ok": True})
            return
        if path == "/recommendations":
            user_id = str(body.get("user_id", ""))
            cart = body.get("product_ids") or []
            if not isinstance(cart, list):
                self._json(400, {"error": "product_ids must be an array"})
                return
            self._json(200, _list_recs(user_id, cart))
            return
        self._json(404, {"error": "not found"})


def main() -> None:
    host = "127.0.0.1"
    port = int(__import__("os").environ.get("REST_PORT", "8090"))
    httpd = ThreadingHTTPServer((host, port), Handler)
    print(f"REST recs control listening on http://{host}:{port}", flush=True)
    httpd.serve_forever()


if __name__ == "__main__":
    main()
