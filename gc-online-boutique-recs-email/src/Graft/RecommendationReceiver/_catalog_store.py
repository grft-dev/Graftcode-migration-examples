"""In-memory product catalog for the Day-9 Boutique recommendations showcase.

Private module (leading underscore) so Graft discovery does not expose store
helpers as a public Receiver surface.

**Import / init side-effect discipline:** this module reseeds the catalog at
import time (see bottom). Gateway GMA loads the Receiver package once per
process — callers must not assume import-order mutates shared remote state
across Gateway restarts. Prefer explicit ``reset_catalog`` / ``set_seed`` on
the public façade for bench reproducibility.
"""

from __future__ import annotations

import json
import random
import threading
from typing import Any

# Fixed Boutique-style demo SKUs (ids only — no Go productcatalog dependency).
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


class _CatalogStore:
    _lock = threading.RLock()
    _product_ids: list[str] = []
    _rng = random.Random(42)
    _max_responses = 5

    @classmethod
    def reset(cls, seed: int = 42) -> None:
        with cls._lock:
            cls._product_ids = list(_SEED_PRODUCT_IDS)
            cls._rng = random.Random(seed)

    @classmethod
    def set_seed(cls, seed: int) -> None:
        with cls._lock:
            cls._rng = random.Random(seed)

    @classmethod
    def ping(cls) -> str:
        return "recs-receiver-ok"

    @classmethod
    def catalog_count(cls) -> int:
        with cls._lock:
            return len(cls._product_ids)

    @classmethod
    def catalog_json(cls) -> str:
        with cls._lock:
            ids = list(cls._product_ids)
        return json.dumps({"product_ids": ids, "count": len(ids)})

    @classmethod
    def list_recommendations(cls, user_id: str, product_ids_json: str) -> str:
        """Mirror Boutique ListRecommendations: sample catalog minus cart ids."""
        _ = user_id  # upstream accepts user_id; algorithm ignores it
        try:
            cart_ids = json.loads(product_ids_json or "[]")
        except json.JSONDecodeError as exc:
            raise ValueError("product_ids_json must be a JSON array of strings") from exc
        if not isinstance(cart_ids, list):
            raise ValueError("product_ids_json must be a JSON array")
        cart_set = {str(x) for x in cart_ids}

        with cls._lock:
            filtered = [pid for pid in cls._product_ids if pid not in cart_set]
            num_return = min(cls._max_responses, len(filtered))
            if num_return <= 0:
                picked: list[str] = []
            else:
                picked = cls._rng.sample(filtered, num_return)

        payload: dict[str, Any] = {
            "product_ids": picked,
            "count": len(picked),
        }
        return json.dumps(payload)


# Seed on import so remote Gateway starts with a known catalog.
# Callers that need a fresh RNG must call RecommendationReceiver.set_seed /
# reset_catalog explicitly — do not rely on re-importing this private module.
_CatalogStore.reset(42)
