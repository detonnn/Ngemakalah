// Upstash REST (tanpa dependency). Tanpa env, pakai memori supaya `npm run dev` tetap bisa dicoba.
const mem = new Map()
const now = () => Date.now()
const cfg = () => !!(process.env.UPSTASH_REDIS_REST_URL && process.env.UPSTASH_REDIS_REST_TOKEN)

function memGet(k) {
  const e = mem.get(k)
  if (!e) return null
  if (e.exp && e.exp < now()) { mem.delete(k); return null }
  return e.v
}
function memSet(k, v, ttl = 0, nx = false) {
  if (nx && memGet(k) !== null) return null
  mem.set(k, { v, exp: ttl ? now() + ttl * 1000 : 0 })
  return 'OK'
}

async function redis(...args) {
  if (!cfg()) {
    const [cmd, k, a, b] = args
    if (cmd === 'GET') return memGet(k)
    if (cmd === 'SET') return memSet(k, a, Number(args[args.indexOf('EX') + 1]) || 0, args.includes('NX'))
    if (cmd === 'EXPIRE') { const v = memGet(k); if (v === null) return 0; memSet(k, v, Number(a)); return 1 }
    if (cmd === 'TTL') { const e = mem.get(k); if (!e) return -2; return e.exp ? Math.max(0, Math.ceil((e.exp - now()) / 1000)) : -1 }
    if (cmd === 'DEL') return mem.delete(k) ? 1 : 0
    if (cmd === 'LPUSH') { const v = memGet(k) || []; v.unshift(a); memSet(k, v); return v.length }
    if (cmd === 'LTRIM') { memSet(k, (memGet(k) || []).slice(a, b + 1)); return 'OK' }
    if (cmd === 'LRANGE') { const v = memGet(k) || []; return v.slice(a, b === -1 ? undefined : b + 1) }
    if (cmd === 'LSET') { const v = memGet(k) || []; v[a] = b; memSet(k, v); return 'OK' }
    return null
  }
  const r = await fetch(process.env.UPSTASH_REDIS_REST_URL, {
    method: 'POST',
    headers: { Authorization: `Bearer ${process.env.UPSTASH_REDIS_REST_TOKEN}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(args)
  })
  if (!r.ok) throw new Error(await r.text())
  const j = await r.json()
  if (j.error) throw new Error(j.error)
  return j.result
}

export const get = k => redis('GET', k)
export const set = (k, v, ttl = 0, nx = false) => redis('SET', k, v, ...(ttl ? ['EX', ttl] : []), ...(nx ? ['NX'] : []))
export const ttl = k => redis('TTL', k)
export const del = k => redis('DEL', k)
export const push = (k, v) => redis('LPUSH', k, v)
export const trim = (k, a, b) => redis('LTRIM', k, a, b)
export const range = (k, a, b) => redis('LRANGE', k, a, b)
export const setAt = (k, i, v) => redis('LSET', k, i, v)
export const sessionOf = req => (req.headers?.authorization || '').startsWith('Bearer ') ? req.headers.authorization.slice(7) : ''

export async function body(req) {
  try {
    let v
    if (req.body !== undefined && req.body !== null) v = typeof req.body === 'string' ? JSON.parse(req.body) : req.body
    else { let s = ''; for await (const c of req) s += c; v = s ? JSON.parse(s) : {} }
    return v && typeof v === 'object' && !Array.isArray(v) ? v : {}
  } catch { return {} }
}

export const send = (res, status, data) => {
  res.statusCode = status
  res.setHeader('Content-Type', 'application/json; charset=utf-8')
  res.end(JSON.stringify(data))
}
