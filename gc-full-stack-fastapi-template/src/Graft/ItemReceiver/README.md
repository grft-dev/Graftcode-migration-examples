# item-receiver

Python 3 Graftcode Receiver façade for the FastAPI full-stack template **items** domain.

Host with Gateway:

```bash
gg ./ --runtime python --port 9080 --httpPort 9081 \
  --types item_receiver.ItemReceiver \
  --methods ping,list_items_json,get_item_json,create_item,update_item,delete_item,count_items
```

`--types` must be the fully qualified Python name (`module.Class`), i.e.
`item_receiver.ItemReceiver` - a bare `ItemReceiver` does not match.
Prefer `../scripts/run-gg-items.sh` (or `run-gg-items.ps1` on Windows).

Public contract uses portable primitives + JSON strings (no auth, no SQL).
`get_item_json` returns the JSON literal `null` for an unknown id.

> **Security:** there is no authentication or per-user ownership here (upstream
> uses `CurrentUser` + `owner_id`). Anyone who can reach the gateway port can
> read and change all items. `reset_store` (wipe everything) is intentionally
> left out of `--methods`; add it only for a local demo.
