#!/usr/bin/env python3
"""Smoke: email-style Python Caller → RecommendationReceiver via Graft.

Narrative: an emailservice-style worker personalizes an order confirmation by
fetching product recommendations (Boutique ListRecommendations semantics)
through Graft instead of gRPC stubs.

Usage:
  python smoke.py [remote|inmemory]

Install the Graft first (Vision / gg stdout). Note: pip may reject the wheel
when METADATA Version is ``1.0.0+0`` vs filename ``1.0.0`` — use
``scripts/install-pip-graft.sh``. Dependency: ``hypertube-python-sdk``.

inmemory also needs Hypertube activation:
  export HYPERTUBE_KEY=…   # docs quick-start sample — NOT Portal Project Key
First successful activate writes ./hypertube.lic (gitignored).
"""

from __future__ import annotations

import importlib
import json
import os
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
RECEIVER_DIR = HERE.parent.parent / "RecommendationReceiver"


def _resolve_graft():
    """Return (GraftConfig, RecommendationReceiver façade class, pkg name)."""
    if os.environ.get("GRAFT_PIP_PACKAGE"):
        pkg = importlib.import_module(os.environ["GRAFT_PIP_PACKAGE"])
    else:
        candidates = []
        try:
            import importlib.metadata as md

            for dist in md.distributions():
                name = (dist.metadata["Name"] or "").lower()
                compact = name.replace("-", "").replace("_", "")
                if "recommendationreceiver" in compact or (
                    "graft" in name and "recommendation" in name
                ):
                    try:
                        top = dist.read_text("top_level.txt")
                    except Exception:  # noqa: BLE001
                        top = None
                    if top:
                        for line in top.splitlines():
                            line = line.strip()
                            if line:
                                candidates.append(line)
                    candidates.append(name.replace("-", "_"))
        except Exception:  # noqa: BLE001
            pass

        candidates.extend(
            [
                "graft_pypi_recommendation_receiver_wuifyi",
                "graft_pypi_recommendation_receiver",
            ]
        )

        pkg = None
        last_err = None
        for name in dict.fromkeys(candidates):
            try:
                pkg = importlib.import_module(name)
                break
            except Exception as exc:  # noqa: BLE001
                last_err = exc
        if pkg is None:
            raise RuntimeError(
                "No Graft package found. Install the Vision pip line "
                f"(possibly with METADATA version patch). Last error: {last_err}"
            )

    GraftConfig = pkg.GraftConfig
    facade = None
    # Same-language Python Grafts usually expose the Receiver class name.
    for path in (
        "recommendation_receiver",
        "RecommendationReceiver",
        "recommendation_receiver.RecommendationReceiver",
    ):
        try:
            if "." in path and not path.startswith("Recommendation"):
                mod = importlib.import_module(f".{path}", pkg.__name__)
                facade = getattr(mod, "RecommendationReceiver")
            else:
                facade = getattr(pkg, path)
            break
        except Exception:  # noqa: BLE001
            continue

    if facade is None:
        # Walk package for class RecommendationReceiver
        import pkgutil

        for _finder, modname, _ispkg in pkgutil.walk_packages(
            pkg.__path__, pkg.__name__ + "."
        ):
            try:
                mod = importlib.import_module(modname)
                if hasattr(mod, "RecommendationReceiver"):
                    facade = getattr(mod, "RecommendationReceiver")
                    break
            except Exception:  # noqa: BLE001
                continue

    if facade is None:
        raise RuntimeError(f"RecommendationReceiver not found under {pkg.__name__}")
    return GraftConfig, facade, pkg.__name__


def configure(GraftConfig, mode: str) -> None:
    if mode == "remote":
        GraftConfig.host = os.environ.get("GRAFT_HOST", "ws://127.0.0.1:9080/ws")
        GraftConfig.module = os.environ.get(
            "GRAFT_MODULE_ID", "recommendation-receiver"
        )
        GraftConfig.stateless = True
    elif mode in ("inmemory", "in-memory"):
        module_path = os.environ.get("GRAFT_MODULE_PATH") or str(RECEIVER_DIR)
        if not Path(module_path).is_dir():
            raise FileNotFoundError(
                f"Receiver module dir not found at {module_path}. "
                "Expected RecommendationReceiver with pyproject.toml."
            )
        GraftConfig.host = "inmemory"
        GraftConfig.module = module_path
        GraftConfig.stateless = True
    else:
        raise ValueError(f"Unknown mode: {mode} (use remote|inmemory)")


def _build_confirmation_subject(user_id: str, recs: list[str]) -> str:
    """Email-service narrative: subject mentions recommended SKUs."""
    if not recs:
        return f"Thanks {user_id} — your Boutique order is confirmed"
    preview = ", ".join(recs[:3])
    return f"Thanks {user_id} — you may also like {preview}"


def smoke(mode: str) -> None:
    GraftConfig, facade, pkg_name = _resolve_graft()
    configure(GraftConfig, mode)

    print(f"MODE={mode}")
    print(f"PKG={pkg_name}")
    print(f"Host={GraftConfig.host}")
    print(f"Module={GraftConfig.module}")

    ping = facade.ping()
    print(f"Ping => {ping}")
    if str(ping) != "recs-receiver-ok":
        raise SystemExit(f"SMOKE FAIL: unexpected ping {ping!r}")

    facade.reset_catalog()
    facade.set_seed(7)

    count = int(facade.catalog_count())
    print(f"CatalogCount => {count}")
    if count < 5:
        raise SystemExit(f"SMOKE FAIL: catalog too small ({count})")

    cart = ["OLJCESPC7Z", "66VCHSJNUP"]
    rec_json = str(
        facade.list_recommendations_json("email-user-1", json.dumps(cart))
    )
    print(f"ListRecommendationsJson => {rec_json}")
    parsed = json.loads(rec_json)
    recs = parsed.get("product_ids") or []
    if not isinstance(recs, list) or len(recs) == 0:
        raise SystemExit("SMOKE FAIL: expected non-empty recommendations")
    for pid in recs:
        if pid in cart:
            raise SystemExit(f"SMOKE FAIL: cart id leaked into recs: {pid}")

    subject = _build_confirmation_subject("email-user-1", [str(x) for x in recs])
    print(f"EmailSubject => {subject}")

    print("SMOKE OK")


def main() -> int:
    mode = (sys.argv[1] if len(sys.argv) > 1 else "remote").lower()
    smoke(mode)
    return 0


if __name__ == "__main__":
    try:
        raise SystemExit(main())
    except Exception as exc:  # noqa: BLE001
        print(exc, file=sys.stderr)
        raise SystemExit(1) from exc
