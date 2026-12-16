# Migration notes — full-stack-fastapi-template → Graftcode

Upstream: [fastapi/full-stack-fastapi-template](https://github.com/fastapi/full-stack-fastapi-template) @ `a79cf1cd4c4b3884b24a9361844726736ae423fb` (see [UPSTREAM.md](./UPSTREAM.md)).

## What was migrated

| Layer | Upstream | This example |
|---|---|---|
| Domain / persistence | `backend/app/models.py`, `crud.py`, `core/` (SQLModel, Postgres, Alembic, JWT, pwdlib argon2/bcrypt, emails) | **unchanged copies** of the upstream files |
| Transport | FastAPI routers in `backend/app/api/routes/*`, `deps.py`, `main.py` (HTTP/JSON + OpenAPI) | **`backend/graft_api.py`**: 5 Receiver classes with `@staticmethod`s hosted by Graftcode Gateway (`gg --runtime python`) over WebSocket; `app/api/` and `app/main.py` removed |
| Frontend client | `@hey-api/openapi-ts` generated `src/client` + axios | generated **graft-api** npm package (installed from the gateway's registry by `npm run setup`) + thin wrapper `src/graft/client.ts` |
| Infra | compose: db, adminer, traefik, prestart, backend, frontend, mailcatcher | `compose.yml`: db, mailpit, backend (gg), frontend; traefik/adminer dropped (no HTTP API to route) |
| Tests | backend pytest (FastAPI TestClient) + frontend Playwright | frontend Playwright **kept and passing** (62/62); backend pytest **not ported** (replaced by `frontend/scripts/smoke-graft.mjs`, 54 checks through the same graft client) |

## Endpoint → Graft method mapping

Methods that need a user read the JWT from the `Authorization: Bearer <jwt>` request header through
graftcode-context (see *Auth* below); no method takes the access token as an argument. Errors keep the
upstream HTTP semantics: the facade raises an exception whose message is `"<status>: <detail>"` (e.g.
`403: The user doesn't have enough privileges`); the TS wrapper turns it into `ApiError(status, detail)`.

| Upstream REST | Graft method (Python → TS camelCase) | Access |
|---|---|---|
| `POST /login/access-token` (form) | `LoginService.login_access_token(username, password) -> Token` | public |
| `POST /login/test-token` | `LoginService.test_token() -> UserPublic` | user |
| `POST /password-recovery/{email}` | `LoginService.recover_password(email) -> Message` | public |
| `POST /reset-password/` | `LoginService.reset_password(token, new_password) -> Message` | reset token |
| `POST /password-recovery-html-content/{email}` | `LoginService.recover_password_html_content(email) -> str` | superuser |
| `GET /users/` | `UsersService.read_users(skip, limit) -> UsersPublic` | superuser |
| `POST /users/` | `UsersService.create_user(email, password, full_name, is_active, is_superuser) -> UserPublic` | superuser |
| `GET /users/me` | `UsersService.read_user_me()` | user |
| `PATCH /users/me` | `UsersService.update_user_me(full_name, email)` (`""` = keep) | user |
| `PATCH /users/me/password` | `UsersService.update_password_me(current_password, new_password)` | user |
| `DELETE /users/me` | `UsersService.delete_user_me()` (superuser → 403) | user |
| `POST /users/signup` | `UsersService.register_user(email, password, full_name)` | public |
| `GET /users/{user_id}` | `UsersService.read_user_by_id(user_id)` | self or superuser |
| `PATCH /users/{user_id}` | `UsersService.update_user(user_id, email, password, full_name, is_active, is_superuser)` (`""` = keep) | superuser |
| `DELETE /users/{user_id}` | `UsersService.delete_user(user_id)` (not self) | superuser |
| `GET /items/` | `ItemsService.read_items(skip, limit) -> ItemsPublic` (own items; superuser: all) | user |
| `GET /items/{id}` | `ItemsService.read_item(id)` | owner or superuser |
| `POST /items/` | `ItemsService.create_item(title, description)` | user |
| `PUT /items/{id}` | `ItemsService.update_item(id, title, description)` | owner or superuser |
| `DELETE /items/{id}` | `ItemsService.delete_item(id)` | owner or superuser |
| `POST /utils/test-email/` | `UtilsService.test_email(email_to)` | superuser |
| `GET /utils/health-check/` | `UtilsService.health_check() -> bool` | public |
| `POST /private/users/` (only `FASTAPI_ENV=development`) | `PrivateService.create_user(email, password, full_name, is_verified)` — added to `--types` only in development, and guarded in code | dev only |

DTOs (`Token`, `Message`, `UserPublic`, `UsersPublic`, `ItemPublic`, `ItemsPublic`) are dataclasses with
`str`/`int`/`bool`/`list[...]` fields; UUIDs and datetimes are ISO strings. Validation reuses the upstream
SQLModel models (`UserCreate`, `ItemCreate`, ...) so error texts match (`422: String should have at least 8 characters`).

## Auth (request headers via graftcode-context)

- **Frontend:** after login `setAuthToken(jwt)` (src/graft/client.ts) stores the token in
  `localStorage.access_token` (as upstream) and calls `GraftConfig.setHeaders({ Authorization: "Bearer <jwt>" })`
  once; on page load the header is restored from localStorage; logout (and any `ApiError` 401/403) calls
  `setAuthToken(null)` → `GraftConfig.setHeaders({})`.
- **Transport:** hypertube-nodejs-sdk 3.2.4 sends the headers with every call. In the **browser** they travel as
  per-call *context metadata* inside the WebSocket message (a browser cannot set WebSocket handshake headers);
  in **Node.js** they are WebSocket handshake headers (a new header set opens a new connection, keyed by headers).
  gg 1.5.5 hands both to the Python runtime as a `ContextMetadata` command (gg debug log: `Context Metadata: authorization(len=…)`).
- **Backend:** `graft_api._bearer_token()` reads `RequestContext.current().get_headers()["authorization"]`
  (graftcode-context **1.1.0**, header names arrive lowercased) and then runs the upstream code path
  (`jwt.decode` + DB lookup = port of `deps.get_current_user`). Missing header or non-Bearer scheme →
  `401: Not authenticated` (like `OAuth2PasswordBearer`), invalid JWT → `403: Could not validate credentials`,
  deleted user → 404, inactive → 400. Permission checks are 1:1 with upstream.
- `LoginService.reset_password(token, new_password)` keeps its `token` argument: it is the *password-reset* token
  from the e-mail link (request body in upstream), not the access token.
- **Pitfall found on the dev machine:** an old `hypertube-python-sdk` (3.2.1) in the per-user site-packages
  (`%APPDATA%\Python\Python314\site-packages`) shadowed the runtime bundled with gg 1.5.5. Its
  `ContextMetadataHandler` calls `RequestContext.set_headers`, which graftcode-context 1.1.0 renamed to
  `_set_headers`, so it silently stored the headers in an unused attribute → every call got `401`. Fix: upgrade it
  to the bundled version (`python -m pip install --user hypertube-python-sdk==3.2.4`). (`PYTHONNOUSERSITE=1` also
  avoided the shadowing, but then gg's module analysis found 0 types on that machine, so it is not used.)

## gg 1.5.5 (prerelease) vs 1.5.2

Pinned in `backend/Dockerfile` (`GG_VERSION=1.5.5`, `gg_linux_amd64.tar.gz`, layout `bin/gg`) and used on Windows from `gg_windows_amd64.zip`
([release v1.5.5](https://github.com/grft-dev/graftcode-gateway/releases/tag/v1.5.5), published 2026-12-16, **no release notes**; differences below come from `gg --help` diff and tests).

- **CLI:** `--methods` accepts `Method` or `Type.Method` with `*` / `?` wildcards (empty = all). New flags: `--runEndpoint BOOLEAN [0]`
  (experimental `POST /run`; does not enforce `--methods`), `--singleRequest` (one request through the `gg_mcp_handle` C API, no servers),
  `--webSocketServer` / `--httpServer BOOLEAN [1]` (HTTP/WS servers; run only with `--GV`), `--mcp BOOLEAN [1]` (`/mcp`, `/mcpmodel`).
  All existing flags used here (`--modules --runtime --port --httpPort --types --methods --corsAllowedOrigins --verbosity --projectKey`) are unchanged.
- **Request headers:** gg 1.5.5 passes the client's headers to the Python runtime as a `ContextMetadata` command
  (`Context Metadata: authorization(len=…)` at debug verbosity); the bundled runtime is hypertube-python-sdk 3.2.4 and fills
  `graftcode.context.request_context.RequestContext` for the duration of the call. This is what makes header auth work.
  If `graftcode-context` is not importable the headers are silently ignored (calls then fail with 401 here).
- **Problem found:** a stale per-user `hypertube-python-sdk` 3.2.1 shadowed the bundled runtime (see *Auth* → pitfall); fixed by upgrading
  it to 3.2.4. No other 1.5.5 problems: smoke 54/54, Playwright 62/62, compose, items microbench all pass; performance equals 1.5.2 (BENCHMARK.md).
- Day-6 items microbenchmark: the generated package id changes on every gg restart. A first smoke run on 1.5.5 failed with a stack trace inside
  `WebSocketClient._processMessage` (against a client package from an earlier gateway run); after restarting gg and re-running `npm run setup`
  it passed (`SMOKE OK`). Most likely a stale package id (not proven) — always re-run `npm run setup` after a restart.

## Gaps and differences (honest list)

- **Backend pytest suite not ported.** It is built on FastAPI's `TestClient`; coverage is replaced by the e2e
  smoke (54 checks) and the upstream Playwright suite (62 tests), both against the real gateway + Postgres.
- **Optional fields:** `""` means "keep / not set" for update methods (`update_user_me`, `update_user`) instead of
  JSON `null`/missing; `full_name`/`description` come back as `""` instead of `null`.
- **Generator gap (graft npm client, Dec 2026):** a DTO field typed `list[OtherDto]` (`UsersPublic.data`,
  `ItemsPublic.data`) gets no getter in the generated TS class. `src/graft/client.ts#listField` reads it through
  the instance's invocation context. Should be reported to the Graftcode team.
- **`--types` must list the DTO classes**, otherwise the IDL references undefined types and grft.dev package
  generation fails with HTTP 500 ("Package generation failed"). Done in `backend/scripts/run-gg-backend.*`.
- Node.js callers that switch identity call `GraftConfig.setHeaders` again (smoke helper `as()`); each distinct
  header set uses its own WebSocket connection. `GraftConfig.invokeWithHeaders(fn, headers)` exists for per-call
  headers but was not needed.
- DTO properties are camelCase in TS (`fullName`, `ownerId`); `plain()` converts them back to the upstream
  snake_case shapes so the React components did not need changes beyond the client calls.
- **No OpenAPI / Swagger UI**; the contract is browsable in Graftcode Vision at `http://localhost:9180`.
- Transport is WebSocket (`ws://`); no TLS / HTTP/2 in this local setup. Production would put TLS in front of gg.
- Without a Project Key the free registry id changes on every gg restart → `npm run setup` re-installs
  `graft-api` (the package hash itself is stable while the API does not change).
- Vite prints an `[EVAL]` warning from `hypertube-nodejs-sdk` (direct `eval('require')`); harmless, build passes.
- `frontend/biome check` on unchanged upstream files reports CRLF formatting on Windows checkouts
  (`core.autocrlf=true`); all files touched by the migration pass.

## Items microbenchmark (Day-6, still present)

The earlier standalone items microbenchmark (`src/Graft/`, `benchmarks/SPEED.md`) is unchanged and independent of
the full migration (no auth, in-memory store, port 9080); re-verified on gg 1.5.5 (`SMOKE OK`). The REST-vs-Graft comparison of the full stack is in
[BENCHMARK.md](./BENCHMARK.md).
