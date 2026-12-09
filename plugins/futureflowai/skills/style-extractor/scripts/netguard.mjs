// Network guard for measure.mjs: the one place that decides which addresses may be reached while a page is
// measured, and the proxy and downloader that enforce it. Chrome gets no other way out: all its traffic (pages,
// redirects, subresources, iframes, workers, WebSockets) goes through the proxy below, which resolves every host
// itself, judges the resolved address and connects to exactly that address (so DNS that changes later cannot
// matter).
// Blocks loopback, private, link-local, metadata, CGNAT, documentation, multicast and reserved ranges, for IPv4 and
// IPv6, after normalisation (IPv4-mapped ::ffff:a.b.c.d, NAT64, 6to4 and IPv4-compatible forms are judged by the
// IPv4 address inside them). Unparsable addresses are blocked. No dependencies.
//
//   MEASURE_ALLOW_PRIVATE=1            allow every address (your own dev server)
//   MEASURE_ALLOW_ORIGIN=host:port,…   allow only these hosts (port left out for 80/443)

import { createWriteStream } from 'node:fs'
import { lookup as dnsLookup } from 'node:dns/promises'
import http from 'node:http'
import https from 'node:https'
import net, { isIP } from 'node:net'

const V4_BLOCKED = [
  ['0.0.0.0', 8], ['10.0.0.0', 8], ['100.64.0.0', 10], ['127.0.0.0', 8], ['169.254.0.0', 16], ['172.16.0.0', 12],
  ['192.0.0.0', 24], ['192.0.2.0', 24], ['192.88.99.0', 24], ['192.168.0.0', 16], ['198.18.0.0', 15],
  ['198.51.100.0', 24], ['203.0.113.0', 24], ['224.0.0.0', 4], ['240.0.0.0', 4],
].map(([ip, bits]) => [v4ToInt(ip), bits])

function v4ToInt(ip) {
  const p = ip.split('.').map(Number)
  if (p.length !== 4 || p.some((n) => !Number.isInteger(n) || n < 0 || n > 255)) return null
  return ((p[0] << 24) | (p[1] << 16) | (p[2] << 8) | p[3]) >>> 0
}

function v4Blocked(n) {
  if (n === null) return true
  return V4_BLOCKED.some(([base, bits]) => ((n ^ base) >>> (32 - bits)) === 0)
}

/** 16 bytes of an IPv6 address, or null when it does not parse. */
export function parseV6(input) {
  let s = String(input).split('%')[0].toLowerCase()
  const dotted = s.match(/^(.*:)(\d+\.\d+\.\d+\.\d+)$/)
  if (dotted) {
    const n = v4ToInt(dotted[2]); if (n === null) return null
    s = `${dotted[1]}${(n >>> 16).toString(16)}:${(n & 0xffff).toString(16)}`
  }
  const halves = s.split('::')
  if (halves.length > 2) return null
  const groups = (t) => (t === '' ? [] : t.split(':'))
  const head = groups(halves[0]), tail = halves.length === 2 ? groups(halves[1]) : []
  if (halves.length === 1 && head.length !== 8) return null
  const fill = 8 - head.length - tail.length
  if (fill < (halves.length === 2 ? 1 : 0)) return null
  const all = [...head, ...Array(halves.length === 2 ? fill : 0).fill('0'), ...tail]
  if (all.length !== 8 || all.some((g) => !/^[0-9a-f]{1,4}$/.test(g))) return null
  return all.flatMap((g) => { const v = parseInt(g, 16); return [v >> 8, v & 255] })
}

const embeddedV4 = (b, at) => (((b[at] << 24) | (b[at + 1] << 16) | (b[at + 2] << 8) | b[at + 3]) >>> 0)

/** True when the address must not be reached. Fail closed: anything unparsable counts as blocked. */
export function isBlockedIp(ip) {
  const kind = isIP(String(ip).split('%')[0])
  if (kind === 4) return v4Blocked(v4ToInt(ip))
  const b = kind === 6 ? parseV6(ip) : null
  if (!b) return true
  const zeros = (from, to) => b.slice(from, to).every((x) => x === 0)
  if (zeros(0, 15) && b[15] <= 1) return true // :: and ::1
  if (zeros(0, 10) && b[10] === 0xff && b[11] === 0xff) return v4Blocked(embeddedV4(b, 12)) // ::ffff:a.b.c.d
  if (zeros(0, 12)) return v4Blocked(embeddedV4(b, 12)) // ::a.b.c.d (IPv4-compatible)
  if (b[0] === 0 && b[1] === 0x64 && b[2] === 0xff && b[3] === 0x9b) { // 64:ff9b::/96 NAT64, 64:ff9b:1::/48 local use
    return b[4] === 0 && b[5] === 0 && b[6] === 0 && b[7] === 0 && zeros(8, 12) ? v4Blocked(embeddedV4(b, 12)) : true
  }
  if (b[0] === 0x20 && b[1] === 0x02) return v4Blocked(embeddedV4(b, 2)) // 6to4 2002:a.b:c.d::
  if (b[0] === 0x20 && b[1] === 0x01 && (b[2] === 0 || (b[2] === 0x0d && b[3] === 0xb8))) return true // Teredo, documentation
  if (b[0] === 0x01 && zeros(1, 8)) return true // 100::/64 discard-only
  if ((b[0] & 0xfe) === 0xfc) return true // fc00::/7 unique local
  if (b[0] === 0xfe) return true // fe80::/10 link-local, fec0::/10 site-local
  if (b[0] === 0xff) return true // multicast
  return false
}

/** A `lookup` for http(s).request that always answers with the one judged address, in the shape the Node version asks for (`all: true` wants an array, Node 20+ asks that way). */
export const pinnedLookup = (address, family) => (_host, opts, cb) => {
  const done = typeof opts === 'function' ? opts : cb
  if (opts && typeof opts === 'object' && opts.all) done(null, [{ address, family }])
  else done(null, address, family)
}

const DEFAULT_PORT = { 'http:': 80, 'https:': 443, 'ws:': 80, 'wss:': 443 }

/**
 * @param {{ allowAll?: boolean, allowOrigins?: string[], resolve?: (host: string) => Promise<string[]> }} [opts]
 */
export function createGuard({ allowAll = false, allowOrigins = [], resolve } = {}) {
  const origins = new Set(allowOrigins.map((o) => o.trim().toLowerCase()).filter(Boolean))
  const resolveHost = resolve ?? (async (h) => (await dnsLookup(h, { all: true })).map((r) => r.address))
  const clean = (h) => h.replace(/^\[|\]$/g, '').replace(/\.$/, '').toLowerCase()
  const allowedHostPort = (host, port) => allowAll || origins.has(`${host}:${port}`) || ((port === 80 || port === 443) && origins.has(host))
  const allowed = (url) => {
    try { const u = new URL(url); return allowedHostPort(clean(u.hostname), Number(u.port) || DEFAULT_PORT[u.protocol] || 0) } catch { return false }
  }
  /** Resolves `host` now and returns the one address to connect to. Throws when any answer is blocked. Never cached. */
  async function resolveChecked(hostname, port) {
    const host = clean(hostname)
    const ips = isIP(host) ? [host] : await resolveHost(host).catch(() => [])
    if (!ips.length) throw new Error('host does not resolve')
    if (!allowedHostPort(host, port)) {
      const bad = ips.find(isBlockedIp)
      if (bad) throw new Error(`private or local address ${bad}`)
    }
    return { ip: ips[0], family: isIP(ips[0].split('%')[0]) === 6 ? 6 : 4 }
  }
  async function check(url) {
    let u
    try { u = new URL(url) } catch { return { ok: false, reason: 'unparsable url' } }
    if (['data:', 'blob:', 'about:'].includes(u.protocol)) return { ok: true }
    if (!DEFAULT_PORT[u.protocol]) return { ok: false, reason: `scheme ${u.protocol}` }
    const host = clean(u.hostname)
    try { await resolveChecked(host, Number(u.port) || DEFAULT_PORT[u.protocol]); return { ok: true, host } } catch (e) { return { ok: false, reason: e.message, host } }
  }
  return { check, allowed, resolve: resolveChecked }
}

export function guardFromEnv(env = process.env) {
  return createGuard({
    allowAll: env.MEASURE_ALLOW_PRIVATE === '1',
    allowOrigins: (env.MEASURE_ALLOW_ORIGIN ?? '').split(','),
  })
}

const splitHostPort = (s) => { const m = String(s).match(/^(?:\[([^\]]+)\]|([^:]+)):(\d+)$/); return m ? [m[1] ?? m[2], Number(m[3])] : [null, 0] }

/**
 * A small forward proxy for Chrome (`--proxy-server`, `--proxy-bypass-list=<-loopback>`). Every request, CONNECT
 * tunnel (https, wss, ws) and plain http request resolves its host here, is judged by the guard and is sent to the
 * address that was judged. `blocked` lists what was refused. `dial` is a seam for tests.
 * @returns {Promise<{ port: number, blocked: string[], close: () => Promise<void> }>}
 */
export async function startGuardProxy(guard, { dial = (ip, port) => net.connect(port, ip) } = {}) {
  const blocked = []
  const sockets = new Set()
  const refuse = (host, e) => { blocked.push(`${host} (${e.message})`) }
  const server = http.createServer(async (req, res) => {
    let u
    try { u = new URL(req.url) } catch { res.writeHead(400).end(); return }
    if (u.protocol !== 'http:') { res.writeHead(403).end('blocked by measure.mjs'); return }
    const port = Number(u.port) || 80
    let ip
    try { ({ ip } = await guard.resolve(u.hostname, port)) } catch (e) {
      refuse(u.host, e); res.writeHead(403, { 'content-type': 'text/plain' }).end(`blocked by measure.mjs: ${e.message}`); return
    }
    const headers = { ...req.headers }; delete headers['proxy-connection']; delete headers['proxy-authorization']
    const up = http.request({ method: req.method, path: u.pathname + u.search, headers, createConnection: () => dial(ip, port) }, (r) => { res.writeHead(r.statusCode, r.headers); r.pipe(res) })
    up.setTimeout(120000, () => up.destroy())
    up.on('error', () => { if (!res.headersSent) res.writeHead(502); res.end() })
    res.on('close', () => up.destroy())
    req.pipe(up)
  })
  server.on('connection', (c) => { sockets.add(c); c.on('close', () => sockets.delete(c)); c.on('error', () => {}) })
  server.on('connect', async (req, client, head) => {
    const [host, port] = splitHostPort(req.url)
    let ip
    try {
      if (!host) throw new Error('bad CONNECT target')
      ;({ ip } = await guard.resolve(host, port))
    } catch (e) { refuse(String(req.url), e); client.end('HTTP/1.1 403 Forbidden\r\nConnection: close\r\n\r\n'); return }
    const up = dial(ip, port)
    sockets.add(up); up.on('close', () => sockets.delete(up))
    up.once('connect', () => { client.write('HTTP/1.1 200 Connection Established\r\n\r\n'); if (head?.length) up.write(head); up.pipe(client); client.pipe(up) })
    up.on('error', () => client.destroy()); client.on('error', () => up.destroy()); client.on('close', () => up.destroy())
    up.setTimeout(300000, () => up.destroy())
  })
  await new Promise((r) => server.listen(0, '127.0.0.1', r))
  return {
    port: server.address().port, blocked,
    close: () => new Promise((r) => { for (const s of sockets) s.destroy(); server.close(() => r()); server.closeAllConnections?.() }),
  }
}

/**
 * Downloads one media URL (for example from an Apify dataset) through the same rule: https only, the host is resolved
 * here, judged, and the connection goes to that address; redirects are followed (at most 3) and judged the same way.
 * Throws when refused. Returns { bytes, type }.
 */
export async function guardedFetch(url, file, guard, { maxBytes = 300 * 1024 * 1024, timeoutMs = 120000, hops = 3, tls = {} } = {}) {
  let u = new URL(url)
  for (let hop = 0; hop <= hops; hop++) {
    if (u.protocol !== 'https:' && !(u.protocol === 'http:' && guard.allowed(u.href))) throw new Error(`refusing ${u.protocol}//: only https downloads`)
    if (u.username || u.password) throw new Error('refusing a url with credentials')
    const { ip, family } = await guard.resolve(u.hostname, Number(u.port) || DEFAULT_PORT[u.protocol])
    const lib = u.protocol === 'https:' ? https : http
    const res = await new Promise((resolve, reject) => {
      const req = lib.request(u, { method: 'GET', timeout: timeoutMs, headers: { 'user-agent': 'measure.mjs', accept: '*/*' }, lookup: pinnedLookup(ip, family), ...tls }, resolve)
      req.on('timeout', () => req.destroy(new Error('timeout'))); req.on('error', reject); req.end()
    })
    if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) { res.resume(); u = new URL(res.headers.location, u); continue }
    if (res.statusCode !== 200) { res.resume(); throw new Error(`download failed: HTTP ${res.statusCode}`) }
    return await new Promise((resolve, reject) => {
      let bytes = 0
      const out = createWriteStream(file)
      res.on('data', (d) => { bytes += d.length; if (bytes > maxBytes) { res.destroy(new Error(`over ${maxBytes} bytes`)) } })
      res.on('error', (e) => { out.destroy(); reject(e) })
      out.on('error', reject); out.on('finish', () => resolve({ bytes, type: res.headers['content-type'] ?? '' }))
      res.pipe(out)
    })
  }
  throw new Error('too many redirects')
}
