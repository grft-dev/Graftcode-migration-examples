#!/usr/bin/env node
/**
 * End-to-end smoke test of the migrated backend through the SAME generated
 * Graft client the React app uses ("graft-api"), but from Node.
 *
 * Needs: gg backend running (GRAFT_HOST, default ws://127.0.0.1:9180/ws),
 * Postgres migrated + first superuser, mailpit (MAILPIT_HOST, default
 * http://localhost:8025) for the password-recovery flow.
 * Auth: JWT in the Authorization header via GraftConfig.setHeaders (see as()).
 * Reads FIRST_SUPERUSER / FIRST_SUPERUSER_PASSWORD from ../.env (or env).
 */
import fs from "node:fs"
import path from "node:path"
import { fileURLToPath } from "node:url"
import {
  GraftConfig,
  ItemPublic,
  ItemsService,
  LoginService,
  UserPublic,
  UsersService,
  UtilsService,
} from "graft-api"

const here = path.dirname(fileURLToPath(import.meta.url))
const envFile = path.resolve(here, "../../.env")
if (fs.existsSync(envFile)) {
  for (const line of fs.readFileSync(envFile, "utf8").split(/\r?\n/)) {
    const mm = /^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/.exec(line)
    if (mm && process.env[mm[1]] === undefined)
      process.env[mm[1]] = mm[2].replace(/^["']|["']$/g, "")
  }
}
GraftConfig.host = process.env.GRAFT_HOST || "ws://127.0.0.1:9180/ws"
GraftConfig.module = "fastapi-template-api"
GraftConfig.stateless = true
const MAILPIT = process.env.MAILPIT_HOST || "http://localhost:8025"

const snake = (s) => s.replace(/[A-Z]/g, (c) => `_${c.toLowerCase()}`)
const isThenable = (v) => !!v && typeof v.then === "function"
// Same conversion as src/graft/client.ts: DTO getters -> plain snake_case object.
async function plain(v) {
  if (isThenable(v)) return plain(await v)
  if (v === null || v === undefined || typeof v !== "object") return v
  if (Array.isArray(v)) return Promise.all(v.map(plain))
  const getters = []
  for (
    let p = Object.getPrototypeOf(v);
    p && p !== Object.prototype;
    p = Object.getPrototypeOf(p)
  )
    for (const n of Object.getOwnPropertyNames(p)) {
      const d = Object.getOwnPropertyDescriptor(p, n)
      const m = /^get_(.+)$/.exec(n)
      if (m && d && typeof d.value === "function")
        getters.push([snake(m[1]), d.value])
    }
  const vals = await Promise.all(getters.map(([, fn]) => plain(fn.call(v))))
  const out = {}
  getters.forEach(([k], i) => {
    out[k] = vals[i]
  })
  return out
}
// Generator gap workaround (see client.ts listField): list[Dto] fields have no getter.
async function page(pgPromise, Type) {
  const pg = await pgPromise
  let ctx = pg.instance.getInstanceField("data").execute()
  if (isThenable(ctx)) ctx = await ctx
  const items =
    ctx == null || ctx.getValue?.() == null ? [] : await ctx.retrieveArray()
  return {
    count: await plain(pg.count),
    data: await plain(items.map((i) => new Type(i))),
  }
}
const statusOf = (e) => {
  const m = /(?:^|[\s:'"(])([1-5]\d\d): ([^\n]*)/.exec(String(e?.message ?? e))
  return m ? Number(m[1]) : null
}

let pass = 0
let fail = 0
const ok = (name, cond, extra = "") => {
  if (cond) {
    pass++
    console.log(`PASS  ${name}${extra ? `  ${extra}` : ""}`)
  } else {
    fail++
    console.log(`FAIL  ${name}${extra ? `  ${extra}` : ""}`)
  }
}
async function expectStatus(name, status, fn) {
  try {
    await fn()
    ok(name, false, `(no error, expected ${status})`)
  } catch (e) {
    const s = statusOf(e)
    ok(
      name,
      s === status,
      "(got " +
        s +
        ": " +
        String(e?.message ?? e)
          .split("\n")[0]
          .slice(0, 120) +
        ")",
    )
  }
}
const P = async (p) => plain(await p)
// Auth like the React app (src/graft/client.ts#setAuthToken): the JWT is set as the
// "Authorization: Bearer <jwt>" header with GraftConfig.setHeaders and sent with every
// following call; the backend reads it via graftcode-context. Switching identity in this
// test = calling setHeaders again (null = no header).
const as = (token, fn) => {
  GraftConfig.setHeaders(token ? { Authorization: `Bearer ${token}` } : {})
  return fn()
}

const t0 = Date.now()
const rnd = Math.random().toString(36).slice(2, 8)
const userA = {
  email: `alice-${rnd}@example.com`,
  pw: "alicepass123",
  name: `Alice ${rnd}`,
}
const userB = {
  email: `bob-${rnd}@example.com`,
  pw: "bobpass1234",
  name: `Bob ${rnd}`,
}

try {
  ok("utils.healthCheck", (await UtilsService.healthCheck()) === true)

  const su = await P(
    LoginService.loginAccessToken(
      process.env.FIRST_SUPERUSER,
      process.env.FIRST_SUPERUSER_PASSWORD,
    ),
  )
  ok(
    "login superuser",
    typeof su.access_token === "string" && su.access_token.length > 20,
    `token_type=${su.token_type}`,
  )
  const SU = su.access_token
  await expectStatus("login wrong password -> 400", 400, () =>
    LoginService.loginAccessToken(
      process.env.FIRST_SUPERUSER,
      "wrong-password",
    ),
  )

  const a = await P(
    UsersService.registerUser(userA.email, userA.pw, userA.name),
  )
  ok("signup A", a.email === userA.email && a.is_superuser === false, a.id)
  await expectStatus("signup duplicate -> 400", 400, () =>
    UsersService.registerUser(userA.email, userA.pw, userA.name),
  )
  await expectStatus("signup short password -> 422", 422, () =>
    UsersService.registerUser(`x-${rnd}@example.com`, "short", ""),
  )
  const b = await P(
    UsersService.registerUser(userB.email, userB.pw, userB.name),
  )
  ok("signup B", b.email === userB.email)

  const A = (await P(LoginService.loginAccessToken(userA.email, userA.pw)))
    .access_token
  const B = (await P(LoginService.loginAccessToken(userB.email, userB.pw)))
    .access_token
  ok("login A + B", !!A && !!B)

  const meA = await P(as(A, () => UsersService.readUserMe()))
  ok(
    "readUserMe(A)",
    meA.id === a.id && meA.full_name === userA.name,
    JSON.stringify(meA),
  )
  const tt = await P(as(A, () => LoginService.testToken()))
  ok("testToken(A)", tt.email === userA.email)
  await expectStatus("readUserMe(no Authorization header) -> 401", 401, () =>
    as(null, () => UsersService.readUserMe()),
  )
  await expectStatus("readItems(no Authorization header) -> 401", 401, () =>
    as(null, () => ItemsService.readItems(0, 10)),
  )
  await expectStatus("readUserMe(Basic scheme) -> 401", 401, () => {
    GraftConfig.setHeaders({ Authorization: "Basic YWJjOmRlZg==" })
    return UsersService.readUserMe()
  })
  await expectStatus("readUserMe(bad token) -> 403", 403, () =>
    as("not-a-jwt", () => UsersService.readUserMe()),
  )

  const i1 = await P(as(A, () => ItemsService.createItem("A item 1", "first")))
  const i2 = await P(as(A, () => ItemsService.createItem("A item 2", "")))
  ok(
    "createItem x2 (A)",
    i1.owner_id === a.id && i2.owner_id === a.id,
    JSON.stringify(i1),
  )
  await expectStatus("createItem empty title -> 422", 422, () =>
    as(A, () => ItemsService.createItem("", "x")),
  )
  const listA = await page(
    as(A, () => ItemsService.readItems(0, 100)),
    ItemPublic,
  )
  ok(
    "readItems(A) sees own 2",
    listA.count === 2 && listA.data.length === 2,
    `count=${listA.count}`,
  )
  const pageA = await page(
    as(A, () => ItemsService.readItems(1, 1)),
    ItemPublic,
  )
  ok(
    "readItems(A, skip=1, limit=1) pagination",
    pageA.count === 2 && pageA.data.length === 1 && pageA.data[0].id === i1.id,
  )
  const u1 = await P(
    as(A, () => ItemsService.updateItem(i1.id, "A item 1 (edited)", "changed")),
  )
  ok(
    "updateItem(A own)",
    u1.title === "A item 1 (edited)" && u1.description === "changed",
  )
  ok(
    "readItem(A own)",
    (await P(as(A, () => ItemsService.readItem(i1.id)))).title ===
      "A item 1 (edited)",
  )

  const listB = await page(
    as(B, () => ItemsService.readItems(0, 100)),
    ItemPublic,
  )
  ok(
    "readItems(B) does not see A's items",
    listB.count === 0,
    `count=${listB.count}`,
  )
  await expectStatus("readItem(B, A's item) -> 403", 403, () =>
    as(B, () => ItemsService.readItem(i1.id)),
  )
  await expectStatus("updateItem(B, A's item) -> 403", 403, () =>
    as(B, () => ItemsService.updateItem(i1.id, "hack", "")),
  )
  await expectStatus("deleteItem(B, A's item) -> 403", 403, () =>
    as(B, () => ItemsService.deleteItem(i1.id)),
  )
  await expectStatus("readUsers(A non-superuser) -> 403", 403, () =>
    as(A, () => UsersService.readUsers(0, 100)),
  )
  await expectStatus("createUser(A non-superuser) -> 403", 403, () =>
    as(A, () =>
      UsersService.createUser(
        `evil-${rnd}@example.com`,
        "evilpass123",
        "",
        true,
        true,
      ),
    ),
  )
  await expectStatus("updateUser(A -> make self superuser) -> 403", 403, () =>
    as(A, () => UsersService.updateUser(a.id, "", "", "", true, true)),
  )
  await expectStatus("deleteUser(A deletes B) -> 403", 403, () =>
    as(A, () => UsersService.deleteUser(b.id)),
  )
  await expectStatus("readUserById(A reads B) -> 403", 403, () =>
    as(A, () => UsersService.readUserById(b.id)),
  )
  ok(
    "readUserById(A reads self)",
    (await P(as(A, () => UsersService.readUserById(a.id)))).id === a.id,
  )

  const all = await page(
    as(SU, () => ItemsService.readItems(0, 1000)),
    ItemPublic,
  )
  ok(
    "superuser readItems sees A's items",
    all.data.some((x) => x.id === i1.id),
    `count=${all.count}`,
  )
  ok(
    "superuser readItem(A's item)",
    (await P(as(SU, () => ItemsService.readItem(i2.id)))).id === i2.id,
  )
  const users = await page(
    as(SU, () => UsersService.readUsers(0, 1000)),
    UserPublic,
  )
  ok(
    "superuser readUsers",
    users.data.some((x) => x.id === a.id) &&
      users.data.some((x) => x.id === b.id),
    `count=${users.count}`,
  )
  const c = await P(
    as(SU, () =>
      UsersService.createUser(
        `carol-${rnd}@example.com`,
        "carolpass123",
        "Carol",
        true,
        false,
      ),
    ),
  )
  ok("superuser createUser", c.email.startsWith("carol-"))
  const bUpd = await P(
    as(SU, () =>
      UsersService.updateUser(b.id, "", "", "Bob Renamed", true, false),
    ),
  )
  ok("superuser updateUser(B)", bUpd.full_name === "Bob Renamed")
  ok(
    "superuser readUserById(B)",
    (await P(as(SU, () => UsersService.readUserById(b.id)))).full_name ===
      "Bob Renamed",
  )
  await expectStatus("superuser deleteUserMe -> 403", 403, () =>
    as(SU, () => UsersService.deleteUserMe()),
  )
  const suId = (await P(as(SU, () => UsersService.readUserMe()))).id
  await expectStatus("superuser deletes self -> 403", 403, () =>
    as(SU, () => UsersService.deleteUser(suId)),
  )

  const meUpd = await P(
    as(A, () => UsersService.updateUserMe("Alice Updated", "")),
  )
  ok(
    "updateUserMe(A)",
    meUpd.full_name === "Alice Updated" && meUpd.email === userA.email,
  )
  await expectStatus("updateUserMe(A, B's email) -> 409", 409, () =>
    as(A, () => UsersService.updateUserMe("x", userB.email)),
  )
  await expectStatus("updatePasswordMe wrong current -> 400", 400, () =>
    as(A, () => UsersService.updatePasswordMe("wrongpass123", "newalicepass1")),
  )
  ok(
    "updatePasswordMe(A)",
    (
      await P(
        as(A, () => UsersService.updatePasswordMe(userA.pw, "newalicepass1")),
      )
    ).message === "Password updated successfully",
  )
  const A2 = (
    await P(LoginService.loginAccessToken(userA.email, "newalicepass1"))
  ).access_token
  ok("login A with new password", !!A2)

  // Password recovery through mailpit
  let mailOk = false
  try {
    mailOk = (await fetch(`${MAILPIT}/api/v1/info`)).ok
  } catch {}
  if (mailOk) {
    const rec = await P(LoginService.recoverPassword(userB.email))
    ok(
      "recoverPassword(B)",
      rec.message.startsWith("If that email is registered"),
    )
    let html = ""
    for (let t = 0; t < 50 && !html; t++) {
      const s = await (
        await fetch(
          MAILPIT +
            "/api/v1/search?limit=1&query=" +
            encodeURIComponent(`to:${userB.email}`),
        )
      ).json()
      if (s.messages?.[0])
        html = await (
          await fetch(`${MAILPIT}/view/${s.messages[0].ID}.html`)
        ).text()
      else await new Promise((r) => setTimeout(r, 200))
    }
    const tok = /reset-password\?token=([A-Za-z0-9._-]+)/.exec(html)?.[1]
    ok("reset email received (mailpit)", !!tok)
    await expectStatus("resetPassword(bad token) -> 400", 400, () =>
      LoginService.resetPassword("bad.token.value", "whatever123"),
    )
    if (tok) {
      ok(
        "resetPassword(B)",
        (await P(LoginService.resetPassword(tok, "bobresetpass1"))).message ===
          "Password updated successfully",
      )
      ok(
        "login B with reset password",
        !!(await P(LoginService.loginAccessToken(userB.email, "bobresetpass1")))
          .access_token,
      )
    }
  } else {
    console.log(`SKIP  password recovery (mailpit not reachable at ${MAILPIT})`)
  }

  ok(
    "deleteItem(A own)",
    (await P(as(A2, () => ItemsService.deleteItem(i2.id)))).message ===
      "Item deleted successfully",
  )
  await expectStatus("readItem(deleted) -> 404", 404, () =>
    as(A2, () => ItemsService.readItem(i2.id)),
  )
  ok(
    "deleteUserMe(A)",
    (await P(as(A2, () => UsersService.deleteUserMe()))).message ===
      "User deleted successfully",
  )
  await expectStatus("token of deleted user -> 404", 404, () =>
    as(A2, () => UsersService.readUserMe()),
  )
  ok(
    "superuser deleteUser(B)",
    (await P(as(SU, () => UsersService.deleteUser(b.id)))).message ===
      "User deleted successfully",
  )
  ok(
    "superuser deleteUser(C)",
    (await P(as(SU, () => UsersService.deleteUser(c.id)))).message ===
      "User deleted successfully",
  )
} catch (e) {
  fail++
  console.log(`FAIL  unexpected error: ${e?.stack || e}`)
}
console.log(`\n${pass} passed, ${fail} failed  (${Date.now() - t0} ms)`)
process.exit(fail ? 1 : 0)
