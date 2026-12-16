# Graft layer — Payments (.NET → Python)

```text
PaymentsReceiver/                 # .NET façade + in-memory store
fixtures/python-payments-caller/  # pip Graft smoke / bench / flip
fixtures/rest-payments-control/   # stdlib HTTP control
scripts/run-gg-payments.sh
scripts/install-pip-graft.sh
```

## Host

```bash
export PATH="$HOME/.dotnet:$HOME/.local/bin:$PATH"
export DOTNET_ROOT="$HOME/.dotnet"
dotnet publish -c Release -o PaymentsReceiver/publish PaymentsReceiver
# GRAFTCODE_PROJECT_KEY from internal secrets — never commit
./scripts/run-gg-payments.sh
```

## Caller

```bash
# See MIGRATION.md if pip rejects 1.0.0 vs 1.0.0+0 metadata
./scripts/install-pip-graft.sh   # after setting REGISTRY_SIMPLE + PKG from Vision
cd fixtures/python-payments-caller
python3 smoke.py remote
# HYPERTUBE_KEY=… from docs quick-start (not Project Key)
python3 smoke.py inmemory
```
