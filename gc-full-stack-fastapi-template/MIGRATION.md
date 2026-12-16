# Migration notes — full-stack-fastapi-template → Graftcode

Upstream: [fastapi/full-stack-fastapi-template](https://github.com/fastapi/full-stack-fastapi-template) @ `a79cf1cd4c4b3884b24a9361844726736ae423fb` (see [UPSTREAM.md](./UPSTREAM.md)).

## What was migrated

| Layer | Upstream | This example |
|---|---|---|
| Domain / persistence | `backend/app/models.py`, `crud.py`, `core/` (SQLModel, Postgres, Alembic, JWT, pwdlib argon2/bcrypt, emails) | **unchanged copies** of the upstream files |
| Transport | FastAPI routers in `backend/app/api/routes/*`, `deps.py`, `main.py` (HTTP/JSON + OpenAPI) | **`backend/graft_api.py`**: 5 Receiver classes with `@staticmethod`s hosted by Graftcode Gateway (`gg --runtime python`) over WebSocket; `app/api/` and `app/main.py` removed |
| Frontend client | `@hey-api/openapi-ts` generated `src/client` + axios | generated **graft-api** npm package (installed from the gateway's registry by `npm run setup`) + thin wrapper `src/graft/client.ts` |
| Infra | compose: db, adminer, traefik, prestart, backend, frontend, mailcatcher | `compose.yml`: db, mailpit, backend (gg), frontend; traefik/adminer dropped (no HTTP API to route) |
| Tests | backend pytest (FastAPI TestClient) + frontend Playwright | frontend Playwright **kept and passing** (62/62); backend pytest **not ported** (replaced by `frontend/scripts/smoke-graft.mjs`, 51 checks through the same graft client) |

## Endpoint → Graft method mapping

Every method that needs a user takes the JWT as the first argument `token` (see *Auth* below). Errors keep the
upstream HTTP semantics: the facade raises an exception whose message is `"<status>: <detail>"` (e.g.
`403: The user doesn't have enough privileges`); the TS wrapper turns it into `ApiError(status, detail)`.

| Upstream REST | Graft method (Python → TS camelCase) | Access |
|---|---|---|
| `POST /login/access-token` (form) | `LoginService.login_access_token(username, password) -> Token` | public |
| `POST /login/test-token` | `LoginService.test_token(token) -> UserPublic` | user |
| `POST /password-recovery/{email}` | `LoginService.recover_password(email) -> Message` | public |
| `POST /reset-password/` | `LoginService.reset_password(token, new_password) -> Message` | reset token |
| `POST /password-recovery-html-content/{email}` | `LoginService.recover_password_html_content(token, email) -> str` | superuser |
| `GET /users/` | `UsersService.read_users(token, skip, limit) -> UsersPublic` | superuser |
| `POST /users/` | `UsersService.create_user(token, email, password, full_name, is_active, is_superuser) -> UserPublic` | superuser |
| `GET /users/me` | `UsersService.read_user_me(token)` | user |
| `PATCH /users/me` | `UsersService.update_user_me(token, full_name, email)` (`""` = keep) | user |
| `PATCH /users/me/password` | `UsersService.update_password_me(token, current_password, new_password)` | user |
| `DELETE /users/me` | `UsersService.delete_user_me(token)` (superuser → 403) | user |
| `POST /users/signup` | `UsersService.register_user(email, password, full_name)` | public |
| `GET /users/{user_id}` | `UsersService.read_user_by_id(token, user_id)` | self or superuser |
| `PATCH /users/{user_id}` | `UsersService.update_user(token, user_id, email, password, full_name, is_active, is_superuser)` (`""` = keep) | superuser |
| `DELETE /users/{user_id}` | `UsersService.delete_user(token, user_id)` (not self) | superuser |
| `GET /items/` | `ItemsService.read_items(token, skip, limit) -> ItemsPublic` (own items; superuser: all) | user |
| `GET /items/{id}` | `ItemsService.read_item(token, id)` | owner or superuser |
| `POST /items/` | `ItemsService.create_item(token, title, description)` | user |
| `PUT /items/{id}` | `ItemsService.update_item(token, id, title, description)` | owner or superuser |
| `DELETE /items/{id}` | `ItemsService.delete_item(token, id)` | owner or superuser |
| `POST /utils/test-email/` | `UtilsService.test_email(token, email_to)` | superuser |
| `GET /utils/health-check/` | `UtilsService.health_check() -> bool` | public |
| `POST /private/users/` (only `FASTAPI_ENV=development`) | `PrivateService.create_user(email, password, full_name, is_verified)` — added to `--types` only in development, and guarded in code | dev only |

DTOs (`Token`, `Message`, `UserPublic`, `UsersPublic`, `ItemPublic`, `ItemsPublic`) are dataclasses with
`str`/`int`/`bool`/`list[...]` fields; UUIDs and datetimes are ISO strings. Validation reuses the upstream
SQLModel models (`UserCreate`, `ItemCreate`, ...) so error texts match (`422: String should have at least 8 characters`).

## Auth

Browsers cannot set headers on a WebSocket handshake, so the facade takes the JWT as an explicit `token`
argument (the frontend reads it from `localStorage.access_token` exactly like upstream). Server side the token is
validated with the upstream code path (`jwt.decode` + DB lookup = port of `deps.get_current_user`). Non-browser
callers can instead send `Authorization: Bearer …` via graftcode-context request headers; the facade falls back to
that when `token` is empty. Permission checks are 1:1 with upstream (owner checks, superuser checks, superuser
cannot delete self, inactive user → 400).

## Gaps and differences (honest list)

- **Backend pytest suite not ported.** It is built on FastAPI's `TestClient`; coverage is replaced by the e2e
  smoke (51 checks) and the upstream Playwright suite (62 tests), both against the real gateway + Postgres.
- **Optional fields:** `""` means "keep / not set" for update methods (`update_user_me`, `update_user`) instead of
  JSON `null`/missing; `full_name`/`description` come back as `""` instead of `null`.
- **Generator gap (graft npm client, Dec 2026):** a DTO field typed `list[OtherDto]` (`UsersPublic.data`,
  `ItemsPublic.data`) gets no getter in the generated TS class. `src/graft/client.ts#listField` reads it through
  the instance's invocation context. Should be reported to the Graftcode team.
- **`--types` must list the DTO classes**, otherwise the IDL references undefined types and grft.dev package
  generation fails with HTTP 500 ("Package generation failed"). Done in `backend/scripts/run-gg-backend.*`.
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
the full migration (no auth, in-memory store, port 9080). The REST-vs-Graft comparison of the full stack is in
[BENCHMARK.md](./BENCHMARK.md).
