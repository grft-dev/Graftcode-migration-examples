"""Graftcode Python Receiver for full-stack-fastapi-template **items**.

Portable public surface only (`str` / `int` / `bool`). List/object payloads are
JSON strings so Python → Node stays inside the portable baseline (docs reject
public `dict` hints; we avoid relying on `list[T]` for this cross-language pack).

Auth / SQLModel / Postgres stay out of scope — see MIGRATION.md.
"""

from __future__ import annotations

from _item_store import _ItemStore


class ItemReceiver:
    @staticmethod
    def ping() -> str:
        return _ItemStore.ping()

    @staticmethod
    def list_items_json() -> str:
        return _ItemStore.list_json()

    @staticmethod
    def get_item_json(item_id: str) -> str:
        """Item as JSON, or the JSON literal ``null`` when the id is unknown."""
        return _ItemStore.get_json(item_id)

    @staticmethod
    def create_item(title: str, description: str) -> str:
        return _ItemStore.create(title, description)

    @staticmethod
    def update_item(item_id: str, title: str, description: str) -> bool:
        return _ItemStore.update(item_id, title, description)

    @staticmethod
    def delete_item(item_id: str) -> bool:
        return _ItemStore.delete(item_id)

    @staticmethod
    def count_items() -> int:
        return _ItemStore.count()

    @staticmethod
    def reset_store() -> bool:
        """Wipe all items (demo/benchmark helper, NO auth).

        Not exposed by default: run-gg-items.sh only adds it to --methods when
        GG_EXPOSE_RESET=1. Never expose this on a shared/public gateway.
        """
        _ItemStore.reset()
        return True
