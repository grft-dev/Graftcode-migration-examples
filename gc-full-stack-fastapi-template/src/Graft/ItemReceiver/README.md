# item-receiver

Python 3 Graftcode Receiver façade for the FastAPI full-stack template **items** domain.

Host with Gateway:

```bash
gg ./ --runtime python --port 9080 --httpPort 9081 \
  --types ItemReceiver \
  --methods ping,list_items_json,get_item_json,create_item,update_item,delete_item,count_items,reset_store
```

Public contract uses portable primitives + JSON strings (no auth, no SQL).
