#!/usr/bin/env python3
"""Smoke: BuySubscription → PrepareMeetingFeePayment → Mark* via Graft.

Usage:
  python smoke.py [remote|inmemory]

Install the Graft first (Vision / gg stdout). Note: pip may reject the wheel
when METADATA Version is ``1.0.0+0`` vs filename ``1.0.0`` — download via
pip's session, rewrite METADATA to ``1.0.0``, then ``pip install`` the fixed
wheel (see MIGRATION.md). Dependency: ``hypertube-python-sdk`` (not
``hypertube-binaries``).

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
RECEIVER_DLL = (
    HERE.parent.parent
    / "PaymentsReceiver"
    / "publish"
    / "MyMeetings.Graft.PaymentsReceiver.dll"
)


def _resolve_graft():
    """Return (GraftConfig, PaymentsReceiverFacade)."""
    if os.environ.get("GRAFT_PIP_PACKAGE"):
        pkg = importlib.import_module(os.environ["GRAFT_PIP_PACKAGE"])
    else:
        # Prefer the known Day-7 package id pattern from Vision.
        candidates = []
        try:
            import importlib.metadata as md

            for dist in md.distributions():
                name = (dist.metadata["Name"] or "").lower()
                if "paymentsreceiver" in name.replace("-", "") or (
                    "graft" in name and "payment" in name
                ):
                    # top_level.txt → importable package
                    top = None
                    try:
                        top = dist.read_text("top_level.txt")
                    except Exception:  # noqa: BLE001
                        pass
                    if top:
                        for line in top.splitlines():
                            line = line.strip()
                            if line:
                                candidates.append(line)
                    # fallback: normalize dist name
                    candidates.append(name.replace("-", "_"))
        except Exception:  # noqa: BLE001
            pass

        # Hard-coded fallbacks for this fixture's Vision id.
        candidates.extend(
            [
                "graft_nuget_mymeetings_graft_paymentsreceiver_gfygrq",
                "graft_nuget_mymeetings_graft_paymentsreceiver_hashid_gfygrq",
            ]
        )

        pkg = None
        last_err = None
        for name in dict.fromkeys(candidates):  # dedupe, keep order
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
    # Generated layout: <pkg>.my_meetings.graft.payments_receiver.payments_receiver_facade
    facade = None
    for path in (
        "my_meetings.graft.payments_receiver.payments_receiver_facade",
        "PaymentsReceiverFacade",
    ):
        try:
            if "." in path:
                mod = importlib.import_module(f".{path}", pkg.__name__)
                facade = getattr(mod, "PaymentsReceiverFacade")
            else:
                facade = getattr(pkg, path)
            break
        except Exception:  # noqa: BLE001
            continue
    if facade is None:
        raise RuntimeError(f"PaymentsReceiverFacade not found under {pkg.__name__}")
    return GraftConfig, facade, pkg.__name__


def configure(GraftConfig, mode: str) -> None:
    if mode == "remote":
        GraftConfig.host = os.environ.get("GRAFT_HOST", "ws://127.0.0.1:9080/ws")
        GraftConfig.module = os.environ.get(
            "GRAFT_MODULE_ID", "mymeetings.graft.paymentsreceiver"
        )
        GraftConfig.stateless = True
    elif mode in ("inmemory", "in-memory"):
        dll = os.environ.get("GRAFT_MODULE_PATH") or str(RECEIVER_DLL)
        if not Path(dll).is_file():
            raise FileNotFoundError(
                f"Publish DLL not found at {dll}. "
                "Run: dotnet publish -c Release -o src/Graft/PaymentsReceiver/publish "
                "src/Graft/PaymentsReceiver"
            )
        GraftConfig.host = "inmemory"
        GraftConfig.module = dll
        GraftConfig.stateless = True
    else:
        raise ValueError(f"Unknown mode: {mode} (use remote|inmemory)")


def smoke(mode: str) -> None:
    GraftConfig, facade, pkg_name = _resolve_graft()
    configure(GraftConfig, mode)

    print(f"MODE={mode}")
    print(f"PKG={pkg_name}")
    print(f"Host={GraftConfig.host}")
    print(f"Module={GraftConfig.module}")

    ping = facade.ping()
    print(f"Ping => {ping}")
    if str(ping) != "payments-ok":
        raise SystemExit(f"SMOKE FAIL: unexpected ping {ping!r}")

    facade.reset_store()

    payment_id = str(facade.buy_subscription("Month", "PL", 60.0, "PLN"))
    print(f"BuySubscription => {payment_id}")
    sub_json = str(facade.get_subscription_json(payment_id))
    print(f"GetSubscriptionJson => {sub_json}")
    parsed = json.loads(sub_json)
    if parsed.get("id") != payment_id or float(parsed.get("value", 0)) != 60.0:
        raise SystemExit("SMOKE FAIL: subscription JSON mismatch")

    fee_id = str(facade.prepare_meeting_fee_payment(100.0, "PLN"))
    print(f"PrepareMeetingFeePayment => {fee_id}")
    marked = facade.mark_meeting_fee_payment_as_paid(fee_id)
    print(f"MarkMeetingFeePaymentAsPaid => {marked}")
    if not bool(marked):
        raise SystemExit("SMOKE FAIL: mark paid returned false")
    fee_json = json.loads(str(facade.get_meeting_fee_json(fee_id)))
    if fee_json.get("status") != "Paid":
        raise SystemExit(f"SMOKE FAIL: fee status {fee_json}")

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
