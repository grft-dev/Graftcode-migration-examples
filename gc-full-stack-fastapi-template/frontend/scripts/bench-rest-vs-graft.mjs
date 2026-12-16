// REST (upstream FastAPI) vs Graft (same backend code behind Graftcode Gateway) benchmark.
// Both servers use the SAME Postgres database, SECRET_KEY and seed data.
//   REST : node:http keep-alive agent (TCP_NODELAY) -> uvicorn app.main:app (upstream, unmodified)
//   Graft: generated graft-api client over WebSocket (stateless=true), exactly as the frontend uses it
// Usage (both servers running):  node scripts/bench-rest-vs-graft.mjs
// Env: REST_URL (http://127.0.0.1:8000/api/v1), GRAFT_HOST (ws://127.0.0.1:9180/ws), REPS=3, N=2000,
//      WARMUP=200, DURATION_S=10, LOGIN_N=300, LOGIN_WARMUP=20, OPS=comma list, CONC=10,50, BENCH_OUT=dir
import fs from "node:fs"
import http from "node:http"
import os from "node:os"
import path from "node:path"
import { fileURLToPath } from "node:url"
import {
  GraftConfig,
  ItemPublic,
  ItemsService,
  LoginService,
  UsersService,
  UtilsService,
} from "graft-api"

const here = path.dirname(fileURLToPath(import.meta.url))
const env = (k, d) => process.env[k] ?? d
const REST = env("REST_URL", "http://127.0.0.1:8000/api/v1")
GraftConfig.host = env("GRAFT_HOST", "ws://127.0.0.1:9180/ws")
GraftConfig.module = "fastapi-template-api"
GraftConfig.stateless = true
const REPS = Number(env("REPS", 3))
const N = Number(env("N", 2000))
const WARMUP = Number(env("WARMUP", 200))
const DURATION_MS = Number(env("DURATION_S", 10)) * 1000
const LOGIN_N = Number(env("LOGIN_N", 300))
const LOGIN_WARMUP = Number(env("LOGIN_WARMUP", 20))
const CONC = env("CONC", "10,50").split(",").map(Number)
const OPS = env("OPS", "health,login,me,list,read,update,create,delete").split(
  ",",
)
const OUT = env("BENCH_OUT", path.resolve(here, "../../benchmarks/fullstack"))
const GG_LABEL = env("GG_LABEL", "gg1.5.5") // label of the gg version under test (output file suffix)
const USER = {
  email: "bench-user@example.com",
  password: "benchpass123",
  full_name: "Bench User",
}
const SEED_ITEMS = 100

// ---- Graft DTO -> plain object (same as src/graft/client.ts) ----
const snake = (s) => s.replace(/[A-Z]/g, (c) => `_${c.toLowerCase()}`)
const isThenable = (v) => !!v && typeof v.then === "function"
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

// ---- REST helpers ----
// node:http keep-alive agent with TCP_NODELAY. (Node's built-in fetch/undici showed a constant
// ~14-15 ms per sequential request on Windows against uvicorn - a client artifact, not server time -
// so it is not used for the comparison.)
const agent = new http.Agent({ keepAlive: true, maxSockets: 256 })
const restUrl = new URL(REST)
function rest(method, url, { token, json, form } = {}) {
  const headers = { Accept: "application/json" }
  let body
  if (token) headers.Authorization = `Bearer ${token}`
  if (json) {
    headers["Content-Type"] = "application/json"
    body = JSON.stringify(json)
  }
  if (form) {
    headers["Content-Type"] = "application/x-www-form-urlencoded"
    body = new URLSearchParams(form).toString()
  }
  if (body) headers["Content-Length"] = Buffer.byteLength(body)
  return new Promise((resolve, reject) => {
    const rq = http.request(
      {
        host: restUrl.hostname,
        port: restUrl.port,
        path: restUrl.pathname + url,
        method,
        headers,
        agent,
      },
      (r) => {
        const chunks = []
        r.on("data", (c) => chunks.push(c))
        r.on("end", () => {
          try {
            const data = JSON.parse(Buffer.concat(chunks).toString("utf8"))
            if (r.statusCode >= 400)
              reject(
                new Error(`${r.statusCode}: ${JSON.stringify(data.detail)}`),
              )
            else resolve(data)
          } catch (e) {
            reject(e)
          }
        })
      },
    )
    rq.on("socket", (s) => s.setNoDelay(true))
    rq.on("error", reject)
    if (body) rq.write(body)
    rq.end()
  })
}

// ---- transports: same operations, same semantics ----
const STOP = Symbol("stop")
function makeOps(kind, ctx) {
  const pool = ctx.pool // ids produced by "create", consumed by "delete"
  if (kind === "rest")
    return {
      health: () => rest("GET", "/utils/health-check/"),
      login: () =>
        rest("POST", "/login/access-token", {
          form: { username: USER.email, password: USER.password },
        }),
      me: () => rest("GET", "/users/me", { token: ctx.token }),
      list: () => rest("GET", "/items/?skip=0&limit=100", { token: ctx.token }),
      read: () => rest("GET", `/items/${ctx.itemId}`, { token: ctx.token }),
      update: () =>
        rest("PUT", `/items/${ctx.itemId}`, {
          token: ctx.token,
          json: { title: "bench updated", description: "u" },
        }),
      create: async () => {
        const it = await rest("POST", "/items/", {
          token: ctx.token,
          json: { title: "bench tmp", description: "c" },
        })
        pool.push(it.id)
        return it
      },
      delete: async () => {
        const id = pool.pop()
        if (!id) return STOP
        return rest("DELETE", `/items/${id}`, { token: ctx.token })
      },
    }
  return {
    health: () => UtilsService.healthCheck(),
    login: () =>
      plain(LoginService.loginAccessToken(USER.email, USER.password)),
    me: () => plain(UsersService.readUserMe()),
    list: () => page(ItemsService.readItems(0, 100), ItemPublic),
    read: () => plain(ItemsService.readItem(ctx.itemId)),
    update: () =>
      plain(ItemsService.updateItem(ctx.itemId, "bench updated", "u")),
    create: async () => {
      const it = await plain(ItemsService.createItem("bench tmp", "c"))
      pool.push(it.id)
      return it
    },
    delete: async () => {
      const id = pool.pop()
      if (!id) return STOP
      return plain(ItemsService.deleteItem(id))
    },
  }
}

// ---- measurement ----
const pct = (sorted, p) =>
  sorted.length
    ? sorted[
        Math.min(sorted.length - 1, Math.ceil((p / 100) * sorted.length) - 1)
      ]
    : NaN
const stats = (lat) => {
  const s = [...lat].sort((a, b) => a - b)
  return {
    n: s.length,
    p50: pct(s, 50),
    p95: pct(s, 95),
    p99: pct(s, 99),
    mean: s.reduce((a, b) => a + b, 0) / (s.length || 1),
  }
}
async function sequential(fn, n) {
  const lat = []
  for (let i = 0; i < n; i++) {
    const t = performance.now()
    const r = await fn()
    if (r === STOP) break
    lat.push(performance.now() - t)
  }
  return stats(lat)
}
async function concurrent(fn, c, durMs) {
  const lat = []
  let errors = 0
  let stop = false
  const end = performance.now() + durMs
  const worker = async () => {
    while (!stop && performance.now() < end) {
      const t = performance.now()
      try {
        const r = await fn()
        if (r === STOP) {
          stop = true
          break
        }
        lat.push(performance.now() - t)
      } catch (e) {
        errors++
        if (errors <= 3)
          console.error("  error:", String(e?.message ?? e).slice(0, 160))
      }
    }
  }
  const t0 = performance.now()
  await Promise.all(Array.from({ length: c }, worker))
  const elapsed = (performance.now() - t0) / 1000
  return {
    ...stats(lat),
    rps: lat.length / elapsed,
    elapsed_s: elapsed,
    errors,
  }
}

// ---- setup: bench user + ~100 items, shared by both transports ----
async function setup() {
  try {
    await rest("POST", "/users/signup", { json: USER })
  } catch (e) {
    if (!String(e.message).startsWith("400")) throw e
  }
  const token = (
    await rest("POST", "/login/access-token", {
      form: { username: USER.email, password: USER.password },
    })
  ).access_token
  let { count, data } = await rest("GET", "/items/?skip=0&limit=1000", {
    token,
  })
  for (const it of data.filter((x) => x.title === "bench tmp")) {
    await rest("DELETE", `/items/${it.id}`, { token })
    count--
  }
  for (let i = count; i < SEED_ITEMS; i++)
    await rest("POST", "/items/", {
      token,
      json: { title: `seed item ${i}`, description: "seeded for benchmark" },
    })
  const items = (await rest("GET", "/items/?skip=0&limit=1000", { token })).data
  return { itemId: items[items.length - 1].id, count: items.length }
}

async function fill(ops, ctx, need) {
  while (ctx.pool.length < need)
    await Promise.all(
      Array.from({ length: Math.min(50, need - ctx.pool.length) }, () =>
        ops.create(),
      ),
    )
}

const median = (xs) => {
  const s = xs.filter((x) => Number.isFinite(x)).sort((a, b) => a - b)
  return s.length ? s[Math.floor((s.length - 1) / 2)] : NaN
}

async function main() {
  const seed = await setup()
  console.log("seeded items:", seed.count)
  const hw = {
    cpu: os.cpus()[0]?.model,
    logical_cpus: os.cpus().length,
    ram_gb: +(os.totalmem() / 2 ** 30).toFixed(1),
    os: `${os.type()} ${os.release()}`,
    node: process.version,
  }
  const runs = [] // {rep, kind, op, seq, c10, c50}
  for (let rep = 1; rep <= REPS; rep++) {
    const order = rep % 2 ? ["rest", "graft"] : ["graft", "rest"] // alternate to reduce ordering bias
    for (const kind of order) {
      const ctx = { pool: [], itemId: seed.itemId, createdN: {} }
      const ops = makeOps(kind, ctx)
      ctx.token = (await ops.login()).access_token
      // Graft: JWT once as Authorization header (as the React app does), read by graftcode-context
      if (kind === "graft")
        GraftConfig.setHeaders({ Authorization: `Bearer ${ctx.token}` })
      // sanity: both transports return the same data shape
      const l = await ops.list()
      if (l.data.length !== 100 || typeof l.count !== "number")
        throw new Error(`${kind} list sanity failed: ${l.data.length}`)
      for (const op of OPS) {
        const fn = ops[op]
        const n = op === "login" ? LOGIN_N : N
        const w = op === "login" ? LOGIN_WARMUP : WARMUP
        if (op === "delete") await fill(ops, ctx, w + n) // untimed: ids to delete
        await sequential(fn, w)
        const seq = await sequential(fn, n)
        const conc = {}
        for (const c of CONC) {
          // delete needs existing ids: top up (untimed) to as many as "create" produced at this concurrency
          if (op === "delete")
            await fill(ops, ctx, ctx.createdN[`c${c}`] ?? 5000)
          conc[`c${c}`] = await concurrent(fn, c, DURATION_MS)
          if (op === "create") ctx.createdN[`c${c}`] = conc[`c${c}`].n
        }
        runs.push({ rep, kind, op, seq, ...conc })
        console.log(
          "rep " +
            rep +
            " " +
            kind.padEnd(5) +
            " " +
            op.padEnd(6) +
            " seq p50=" +
            seq.p50.toFixed(3) +
            "ms p95=" +
            seq.p95.toFixed(3) +
            " | " +
            CONC.map(
              (c) =>
                `c${c} ${conc[`c${c}`].rps.toFixed(0)} rps p95=${conc[`c${c}`].p95.toFixed(2)}${conc[`c${c}`].errors ? ` err=${conc[`c${c}`].errors}` : ""} n=${conc[`c${c}`].n}`,
            ).join(" | "),
        )
      }
      // leftover temp items from concurrent create runs
      for (const id of ctx.pool)
        await rest("DELETE", `/items/${id}`, { token: ctx.token })
    }
  }
  // medians over repetitions
  const summary = {}
  for (const op of OPS)
    for (const kind of ["rest", "graft"]) {
      const rs = runs.filter((r) => r.op === op && r.kind === kind)
      const s = {
        seq_p50: median(rs.map((r) => r.seq.p50)),
        seq_p95: median(rs.map((r) => r.seq.p95)),
        seq_p99: median(rs.map((r) => r.seq.p99)),
      }
      for (const c of CONC) {
        s[`c${c}_rps`] = median(rs.map((r) => r[`c${c}`].rps))
        s[`c${c}_p95`] = median(rs.map((r) => r[`c${c}`].p95))
      }
      ;(summary[op] ??= {})[kind] = s
    }
  const f = (x, d = 2) => (Number.isFinite(x) ? x.toFixed(d) : "n/a")
  const ratio = (g, r) =>
    Number.isFinite(g) && Number.isFinite(r) && r
      ? `${(g / r).toFixed(2)}x`
      : "n/a"
  const lines = []
  lines.push(
    `| op | REST p50 | Graft p50 | p50 G/R | REST p95 | Graft p95 | REST p99 | Graft p99 | ${CONC.map((c) => `REST c${c} rps | Graft c${c} rps | rps G/R | REST c${c} p95 | Graft c${c} p95`).join(" | ")} |`,
  )
  lines.push(`|${" --- |".repeat(8 + CONC.length * 5)}`)
  for (const op of OPS) {
    const r = summary[op].rest,
      g = summary[op].graft
    lines.push(
      "| " +
        op +
        " | " +
        f(r.seq_p50, 3) +
        " | " +
        f(g.seq_p50, 3) +
        " | " +
        ratio(g.seq_p50, r.seq_p50) +
        " | " +
        f(r.seq_p95, 3) +
        " | " +
        f(g.seq_p95, 3) +
        " | " +
        f(r.seq_p99, 3) +
        " | " +
        f(g.seq_p99, 3) +
        " | " +
        CONC.map(
          (c) =>
            `${f(r[`c${c}_rps`], 0)} | ${f(g[`c${c}_rps`], 0)} | ${ratio(g[`c${c}_rps`], r[`c${c}_rps`])} | ${f(r[`c${c}_p95`])} | ${f(g[`c${c}_p95`])}`,
        ).join(" | ") +
        " |",
    )
  }
  const meta = {
    date: new Date().toISOString(),
    hw,
    params: {
      gg: GG_LABEL,
      rest_client: "node:http keep-alive agent, TCP_NODELAY",
      REPS,
      N,
      WARMUP,
      DURATION_MS,
      LOGIN_N,
      LOGIN_WARMUP,
      CONC,
      REST,
      GRAFT_HOST: GraftConfig.host,
      stateless: true,
    },
    seed,
  }
  fs.mkdirSync(OUT, { recursive: true })
  fs.writeFileSync(
    path.join(OUT, `rest-vs-graft-${GG_LABEL}.json`),
    JSON.stringify({ meta, summary, runs }, null, 2),
  )
  fs.writeFileSync(
    path.join(OUT, `rest-vs-graft-${GG_LABEL}.md`),
    `Latency in ms (median of ${REPS} repetitions); G/R = Graft / REST (p50: lower is better, rps: higher is better).\n\n${lines.join("\n")}\n`,
  )
  console.log(`\n${lines.join("\n")}`)
  console.log("\nwritten:", path.join(OUT, `rest-vs-graft-${GG_LABEL}.json`))
}
main().then(
  () => process.exit(0),
  (e) => {
    console.error("BENCH FAILED:", e?.stack || e)
    process.exit(1)
  },
)
