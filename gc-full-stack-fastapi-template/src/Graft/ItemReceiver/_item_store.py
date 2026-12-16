"""In-memory item store for the Day-6 FastAPI items showcase.

Private module (leading underscore) so Graft discovery does not expose the
store helpers as a public Receiver surface. Mirrors the upstream FastAPI
`Item` shape (title + description) without SQLModel / auth / Postgres.
"""

from __future__ import annotations

import json
import threading
import uuid
from typing import Any


class _ItemStore:
    _lock = threading.RLock()
    _items: dict[str, dict[str, Any]] = {}

    @classmethod
    def reset(cls) -> None:
        with cls._lock:
            cls._items = {}
            # Seed one demo item so list is never empty after reset.
            seed_id = str(uuid.uuid4())
            cls._items[seed_id] = {
                "id": seed_id,
                "title": "seed-item",
                "description": "Day-6 Graft showcase seed",
            }

    @classmethod
    def ping(cls) -> str:
        return "item-receiver-ok"

    @classmethod
    def count(cls) -> int:
        with cls._lock:
            return len(cls._items)

    @classmethod
    def list_json(cls) -> str:
        with cls._lock:
            data = list(cls._items.values())
        return json.dumps({"data": data, "count": len(data)})

    @classmethod
    def get_json(cls, item_id: str) -> str:
        with cls._lock:
            item = cls._items.get(item_id)
        # JSON "null" (not "") so callers can always JSON.parse the result
        # and get a clear not-found value (REST control answers 404 here).
        return json.dumps(item)

    @classmethod
    def create(cls, title: str, description: str) -> str:
        item_id = str(uuid.uuid4())
        with cls._lock:
            cls._items[item_id] = {
                "id": item_id,
                "title": title,
                "description": description,
            }
        return item_id

    @classmethod
    def update(cls, item_id: str, title: str, description: str) -> bool:
        with cls._lock:
            if item_id not in cls._items:
                return False
            cls._items[item_id] = {
                "id": item_id,
                "title": title,
                "description": description,
            }
        return True

    @classmethod
    def delete(cls, item_id: str) -> bool:
        with cls._lock:
            if item_id not in cls._items:
                return False
            del cls._items[item_id]
        return True


# Seed on import so remote Gateway starts with a known item.
_ItemStore.reset()
