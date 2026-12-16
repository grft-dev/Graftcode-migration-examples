# Graft layer — FastAPI items

Python Receiver + Node Caller fixtures for Day-6.

```text
ItemReceiver/          # Python module (pyproject name: item-receiver)
fixtures/graft-item-caller/   # Node smoke / bench / flip
fixtures/rest-item-control/   # FastAPI HTTP control + Node clients
scripts/run-gg-items.sh       # Linux/macOS (bash)
scripts/run-gg-items.ps1      # Windows (PowerShell)
```

Host (terminal 1):

```bash
./scripts/run-gg-items.sh        # Windows: .\scripts\run-gg-items.ps1
# optional: GG_BIN, GRAFTCODE_PROJECT_KEY (stable registry), GG_EXPOSE_RESET=1 (local demo only)
```

Caller (terminal 2, gateway running):

```bash
cd fixtures/graft-item-caller
npm run setup                    # registry + package from gg /discover -> .npmrc + npm install
node smoke.mjs remote
# HYPERTUBE_KEY=… from docs quick-start (not Project Key)
node smoke.mjs inmemory
```

See the top-level README for prerequisites and the security note.
