# Graft wiring — post domain

1. Host Receiver: `./scripts/run-gg-post.sh` (set `GRAFTCODE_PROJECT_KEY` for stable registry).
2. Copy the `npm install --registry … @graft/npm-post-receiver_*` line from Vision / gg stdout.
3. Caller: `fixtures/graft-post-caller` — `node smoke.mjs remote|inmemory`.
4. Fair control: `fixtures/trpc-post-control` — same `PostStore`, HTTP tRPC.

Package hash suffix (e.g. `_lk1cab`) is assigned by Gateway; with a Project Key the registry URL stays stable even if the hash changes on republish — re-copy the install line after regenerating.
