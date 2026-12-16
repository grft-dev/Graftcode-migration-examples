"""Graftcode Python Receiver for Online Boutique–style **recommendations**.

Portable public surface only (`str` / `int` / `bool`). Product-id lists travel
as JSON strings so Python → Python (and future Node Callers) stay inside the
portable baseline (docs reject public `dict` / collection hints).

Go productcatalog + full Boutique mesh stay out of scope — see MIGRATION.md.
"""

from __future__ import annotations

from _catalog_store import _CatalogStore


class RecommendationReceiver:
    @staticmethod
    def ping() -> str:
        return _CatalogStore.ping()

    @staticmethod
    def catalog_count() -> int:
        return _CatalogStore.catalog_count()

    @staticmethod
    def catalog_json() -> str:
        return _CatalogStore.catalog_json()

    @staticmethod
    def list_recommendations_json(user_id: str, product_ids_json: str) -> str:
        return _CatalogStore.list_recommendations(user_id, product_ids_json)

    @staticmethod
    def set_seed(seed: int) -> bool:
        _CatalogStore.set_seed(seed)
        return True

    @staticmethod
    def reset_catalog() -> bool:
        _CatalogStore.reset(42)
        return True
