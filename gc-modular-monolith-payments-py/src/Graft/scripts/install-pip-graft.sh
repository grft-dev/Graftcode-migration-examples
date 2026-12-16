#!/usr/bin/env bash
# Install the Day-7 Python Graft when pip rejects Vision's 1.0.0 vs 1.0.0+0 wheel.
# Usage:
#   REGISTRY_SIMPLE=https://grft.dev/simple/<id>__graftcode \
#   PKG=graft-nuget-mymeetings.graft.paymentsreceiver-hashid-gfygrq \
#   ./install-pip-graft.sh
set -euo pipefail

REGISTRY_SIMPLE="${REGISTRY_SIMPLE:?Set REGISTRY_SIMPLE to the Vision --extra-index-url}"
PKG="${PKG:?Set PKG to the Vision pip package name (no ==version)}"
VERSION="${VERSION:-1.0.0}"

python3 - <<PY
from pip._internal.network.session import PipSession
from pathlib import Path
import zipfile, re, subprocess, sys, tempfile, os

simple = os.environ["REGISTRY_SIMPLE"].rstrip("/")
pkg = os.environ["PKG"]
version = os.environ.get("VERSION", "1.0.0")
# Normalize for simple index path (dots often become hyphens in links)
candidates = [
    f"{simple}/{pkg}/",
    f"{simple}/{pkg.replace('.', '-')}/",
]
session = PipSession()
index_html = None
for url in candidates:
    r = session.get(url)
    if r.status_code == 200 and "href=" in r.text:
        index_html = r.text
        print(f"index ok: {url}")
        break
if not index_html:
    raise SystemExit(f"Could not fetch simple index for {pkg}")

m = re.search(r'href="([^"]+\.whl)"', index_html)
if not m:
    raise SystemExit("No .whl link in simple index")
whl_url = m.group(1)
print(f"Downloading {whl_url}")
data = session.get(whl_url).content
tmpdir = Path(tempfile.mkdtemp())
raw = tmpdir / "raw.whl"
raw.write_bytes(data)

fixed_name = None
with zipfile.ZipFile(raw, "r") as zin:
    items = []
    for info in zin.infolist():
        name = info.filename
        blob = zin.read(info.filename)
        name2 = name.replace(f"{version}+0.dist-info", f"{version}.dist-info")
        if name2.endswith("METADATA"):
            text = blob.decode("utf-8")
            text = text.replace(f"Version: {version}+0", f"Version: {version}")
            blob = text.encode("utf-8")
        items.append((name2, blob, info.date_time))
        if name2.endswith(".dist-info/METADATA"):
            # derive wheel filename from RECORD parent
            pass

# Prefer original basename with +0 stripped from dist-info only
base = Path(whl_url).name  # …-1.0.0-py3-none-any.whl
fixed = tmpdir / base
with zipfile.ZipFile(fixed, "w", compression=zipfile.ZIP_DEFLATED) as zout:
    for name, blob, dt in items:
        zi = zipfile.ZipInfo(filename=name, date_time=dt)
        zi.compress_type = zipfile.ZIP_DEFLATED
        zout.writestr(zi, blob)
print(f"Installing {fixed}")
subprocess.check_call([sys.executable, "-m", "pip", "install", "--user", "--force-reinstall", str(fixed)])
print("OK")
PY
