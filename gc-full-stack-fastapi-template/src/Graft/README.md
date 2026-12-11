# Graft layer — FastAPI items

Python Receiver + Node Caller fixtures for Day-6.

```text
ItemReceiver/          # Python module (pyproject name: item-receiver)
fixtures/graft-item-caller/   # Node smoke / bench / flip
fixtures/rest-item-control/   # FastAPI HTTP control + Node clients
scripts/run-gg-items.sh
```

Host:

```bash
export PATH="$HOME/.local/bin:$HOME/.grft/bin:$PATH"
# optional: GRAFTCODE_PROJECT_KEY for stable registry
./scripts/run-gg-items.sh
```

Install the npm line printed by `gg` / Vision into `fixtures/graft-item-caller`, then:

```bash
cd fixtures/graft-item-caller
npm install
npm install hypertube-binaries@^3.2.3   # needed for inmemory
node smoke.mjs remote
# HYPERTUBE_KEY=… from docs quick-start (not Project Key)
node smoke.mjs inmemory
```
