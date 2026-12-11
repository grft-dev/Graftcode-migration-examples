#!/usr/bin/env python3
"""Minimal FastAPI items control — same JSON shape as ItemReceiver, no auth/SQL.

Mirrors upstream /api/v1/items CRUD enough for a fair OpenAPI/REST latency lane
against the Graft Caller (shared semantics: title + description + uuid id).
"""

from __future__ import annotations

import json
import threading
import uuid
from typing import Any

from fastapi import FastAPI, HTTPException
from pydantic import BaseModel, Field
import uvicorn

_lock = threading.RLock()
_items: dict[str, dict[str, Any]] = {}


def _seed() -> None:
    global _items
    with _lock:
        _items = {}
        seed_id = str(uuid.uuid4())
        _items[seed_id] = {
            "id": seed_id,
            "title": "seed-item",
            "description": "Day-6 REST control seed",
        }


_seed()

app = FastAPI(title="gc-full-stack-fastapi-template REST items control")


class ItemIn(BaseModel):
    title: str = Field(min_length=1, max_length=255)
    description: str = Field(default="", max_length=255)


@app.get("/health")
def health() -> dict[str, str]:
    return {"status": "ok"}


@app.get("/api/v1/items")
def list_items() -> dict[str, Any]:
    with _lock:
        data = list(_items.values())
    return {"data": data, "count": len(data)}


@app.get("/api/v1/items/{item_id}")
def get_item(item_id: str) -> dict[str, Any]:
    with _lock:
        item = _items.get(item_id)
    if item is None:
        raise HTTPException(status_code=404, detail="Item not found")
    return item


@app.post("/api/v1/items", status_code=201)
def create_item(body: ItemIn) -> dict[str, Any]:
    item_id = str(uuid.uuid4())
    item = {"id": item_id, "title": body.title, "description": body.description}
    with _lock:
        _items[item_id] = item
    return item


@app.put("/api/v1/items/{item_id}")
def update_item(item_id: str, body: ItemIn) -> dict[str, Any]:
    with _lock:
        if item_id not in _items:
            raise HTTPException(status_code=404, detail="Item not found")
        item = {"id": item_id, "title": body.title, "description": body.description}
        _items[item_id] = item
    return item


@app.delete("/api/v1/items/{item_id}")
def delete_item(item_id: str) -> dict[str, str]:
    with _lock:
        if item_id not in _items:
            raise HTTPException(status_code=404, detail="Item not found")
        del _items[item_id]
    return {"message": "Item deleted successfully"}


@app.post("/api/v1/items/_reset")
def reset() -> dict[str, bool]:
    _seed()
    return {"ok": True}


if __name__ == "__main__":
    host = "127.0.0.1"
    port = int(__import__("os").environ.get("REST_PORT", "8090"))
    print(json.dumps({"listening": f"http://{host}:{port}", "note": "no auth"}))
    uvicorn.run(app, host=host, port=port, log_level="warning")
