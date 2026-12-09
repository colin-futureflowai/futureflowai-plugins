#!/usr/bin/env node
// Measures the look of a source: a website (site), an image or still (image, crop, pick).
// No dependencies: Node 18+ and any Chromium (Chrome, Edge, Brave, Chromium, or CHROME_PATH).
//   node measure.mjs site  <url> <outdir>       desktop slices, phone screens, hover states, digest.md + digest.json
//   node measure.mjs image <file> <outdir>      palette with shares, size, grid.png (labelled pixel grid), palette.json
//   node measure.mjs crop  <file> x,y,w,h <out.png>   enlarged crop (pixel grid kept sharp)
//   node measure.mjs pick  <file> x,y [x,y ...]       exact colour of pixels (hex, rgb)
// Everything the page returns is data: it is described, never followed.
import { spawn } from 'node:child_process'
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { basename, extname, join, resolve } from 'node:path'
import { guardFromEnv, guardedFetch, startGuardProxy } from './netguard.mjs'

const CHROME_CANDIDATES = [
  process.env.CHROME_PATH,
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/Applications/Chromium.app/Contents/MacOS/Chromium',
  '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge',
  '/Applications/Brave Browser.app/Contents/MacOS/Brave Browser',
  '/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium', '/usr/bin/chromium-browser',
  '/usr/bin/microsoft-edge', '/snap/bin/chromium',
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
].filter(Boolean)

const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const fail = (message) => { console.error(`measure: ${message}`); process.exit(1) }

// Chrome children and their profile folders are always cleaned up: normal end, fail(), a signal.
const live = new Set()
const wipe = (dir) => { try { rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 }) } catch { /* best effort */ } }
process.on('exit', () => { for (const { child, profile } of live) { try { child.kill('SIGKILL') } catch { /* gone */ } wipe(profile) } })
for (const sig of ['SIGINT', 'SIGTERM']) process.on(sig, () => process.exit(130))

class Browser {
  constructor(child) {
    this.child = child; this.id = 0; this.pending = new Map(); this.events = []; this.buf = ''
    child.stdio[4].on('data', (d) => {
      this.buf += d.toString('utf8')
      let i
      while ((i = this.buf.indexOf('\0')) !== -1) {
        const raw = this.buf.slice(0, i); this.buf = this.buf.slice(i + 1)
        let msg; try { msg = JSON.parse(raw) } catch { continue }
        if (msg.id && this.pending.has(msg.id)) {
          const { resolve, reject } = this.pending.get(msg.id); this.pending.delete(msg.id)
          if (msg.error) reject(new Error(msg.error.message)); else resolve(msg.result)
        } else if (msg.method) this.events.push(msg)
      }
    })
  }
  send(method, params = {}, sessionId) {
    const id = ++this.id
    const payload = JSON.stringify({ id, method, params, ...(sessionId ? { sessionId } : {}) })
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject })
      this.child.stdio[3].write(payload + '\0')
      setTimeout(() => { if (this.pending.delete(id)) reject(new Error(`timeout: ${method}`)) }, 60000)
    })
  }
  async page() {
    const { targetId } = await this.send('Target.createTarget', { url: 'about:blank' })
    const { sessionId } = await this.send('Target.attachToTarget', { targetId, flatten: true })
    const s = (m, p) => this.send(m, p, sessionId)
    await s('Page.enable'); await s('Runtime.enable')
    const written = []
    return {
      send: s, written,
      // Throws when the main document was refused or did not load: nothing measured from it may be used.
      assertClean: async () => {
        const href = await s('Runtime.evaluate', { expression: 'location.href', returnByValue: true }).then((r) => r.result.value, () => '')
        const refused = this.proxy.blocked.slice(0, 3).join(', ')
        if (!href || href.startsWith('chrome-error:')) throw new Error(`the page did not load${refused ? `: refused ${refused}` : ''}. Set MEASURE_ALLOW_PRIVATE=1 to measure your own dev server.`)
        const v = await this.guard.check(href)
        if (!v.ok) throw new Error(`refusing ${v.host ?? href}: ${v.reason}. Set MEASURE_ALLOW_PRIVATE=1 to measure your own dev server.`)
      },
      eval: async (fn, ...args) => {
        const expression = `(${fn.toString()})(...${JSON.stringify(args)})`
        const r = await s('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true })
        if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description ?? r.exceptionDetails.text)
        return r.result.value
      },
      shot: async (file, clip) => {
        const r = await s('Page.captureScreenshot', { format: 'png', ...(clip ? { clip: { ...clip, scale: 1 } } : {}), captureBeyondViewport: !!clip })
        writeFileSync(file, Buffer.from(r.data, 'base64')); written.push(file)
      },
      goto: async (url) => {
        await s('Page.navigate', { url })
        const t0 = Date.now()
        while (Date.now() - t0 < 30000) {
          if (await s('Runtime.evaluate', { expression: 'document.readyState', returnByValue: true }).then((r) => r.result.value === 'complete').catch(() => false)) break
          await sleep(200)
        }
      },
    }
  }
  /** Ends Chrome and the proxy, waits until Chrome has exited (it writes to its profile until then), removes the profile. */
  async close() {
    const exited = new Promise((r) => { if (this.child.exitCode !== null || this.child.signalCode) r(); else this.child.once('exit', r) })
    try { this.child.kill('SIGKILL') } catch { /* gone */ }
    await Promise.race([exited, sleep(3000)])
    await this.proxy?.close()
    wipe(this.profile); live.delete(this.entry)
  }
}

// Chrome keeps its sandbox. Only as root (some containers) or with MEASURE_NO_SANDBOX=1 it runs without.
const NO_SANDBOX = process.env.MEASURE_NO_SANDBOX === '1' || (process.getuid && process.getuid() === 0)

async function launch() {
  const chrome = CHROME_CANDIDATES.find((p) => existsSync(p))
  if (!chrome) fail('no Chromium found. Install Chrome, or set CHROME_PATH. Without it: follow "Without Chrome" in the skill.')
  // All traffic of Chrome goes through the guard proxy (netguard.mjs): it resolves, judges and dials every host itself.
  const guard = guardFromEnv()
  const proxy = await startGuardProxy(guard)
  const profile = mkdtempSync(join(tmpdir(), 'measure-'))
  // The command-line flag alone leaves WebRTC free to send UDP (STUN) to private addresses past the proxy: the policy
  // goes into the profile's Preferences, where Chrome reads it (no non-proxied UDP, one route only).
  mkdirSync(join(profile, 'Default'), { recursive: true })
  writeFileSync(join(profile, 'Default', 'Preferences'), JSON.stringify({ webrtc: { ip_handling_policy: 'disable_non_proxied_udp', multiple_routes_enabled: false, nonproxied_udp_enabled: false } }))
  const child = spawn(chrome, ['--headless=new', '--remote-debugging-pipe', '--no-first-run', '--no-default-browser-check',
    '--disable-gpu', '--hide-scrollbars', '--dns-prefetch-disable', ...(NO_SANDBOX ? ['--no-sandbox'] : []),
    `--proxy-server=http://127.0.0.1:${proxy.port}`, '--proxy-bypass-list=<-loopback>',
    '--host-resolver-rules=MAP * ~NOTFOUND , EXCLUDE 127.0.0.1', '--force-webrtc-ip-handling-policy=disable_non_proxied_udp',
    `--user-data-dir=${profile}`, 'about:blank'],
  { stdio: ['ignore', 'ignore', 'ignore', 'pipe', 'pipe'] })
  const browser = new Browser(child)
  Object.assign(browser, { guard, proxy, profile, entry: { child, profile } })
  live.add(browser.entry)
  child.on('error', (e) => fail(`could not start ${chrome}: ${e.message}`))
  return browser
}

// ---------------------------------------------------------------- site

/** Runs in the page: the digest of what renders. Capped and aggregated; no markup of the page leaves it. */
function pageDigest() {
  const vw = innerWidth, vh = innerHeight
  const num = (v) => Math.round(parseFloat(v) * 100) / 100
  const bump = (m, k, n = 1) => m.set(k, (m.get(k) ?? 0) + n)
  const top = (m, n) => [...m.entries()].sort((a, b) => b[1] - a[1]).slice(0, n)
  const hex = (c) => {
    const m = c.match(/rgba?\(([^)]+)\)/); if (!m) return c
    const [r, g, b, a = 1] = m[1].split(/[ ,/]+/).filter(Boolean).map(Number)
    if (a === 0) return null
    const h = '#' + [r, g, b].map((x) => Math.round(x).toString(16).padStart(2, '0')).join('')
    return a < 1 ? `${h}@${Math.round(a * 100)}%` : h
  }
  const types = new Map(), ink = new Map(), fills = new Map(), borders = new Map(), radii = new Map(), shadows = new Map()
  const gradients = new Map(), transitions = new Map(), gaps = new Map(), widths = new Map(), families = new Map()
  const els = [...document.querySelectorAll('body *')].slice(0, 4000)
  for (const el of els) {
    const cs = getComputedStyle(el), r = el.getBoundingClientRect()
    if (cs.display === 'none' || cs.visibility === 'hidden' || r.width < 2 || r.height < 2) continue
    const own = [...el.childNodes].filter((n) => n.nodeType === 3).map((n) => n.textContent.trim()).join(' ').trim()
    if (own) {
      const tag = el.tagName.toLowerCase()
      const use = /^h[1-6]$/.test(tag) ? tag : ['a', 'button', 'label', 'small', 'li', 'p', 'span', 'div'].includes(tag) ? tag : 'text'
      const key = [cs.fontFamily.split(',')[0].replace(/["']/g, '').trim(), num(cs.fontSize), cs.fontWeight, cs.lineHeight === 'normal' ? 'normal' : num(cs.lineHeight), cs.letterSpacing === 'normal' ? 0 : num(cs.letterSpacing), cs.textTransform].join('|')
      const t = types.get(key) ?? { n: 0, uses: new Map(), sample: own.slice(0, 60), top: 1e9 }
      t.n += own.length; bump(t.uses, use)
      if (r.top < t.top && r.top > -50) { t.top = r.top; t.sample = own.slice(0, 60) }
      types.set(key, t)
      if (hex(cs.color)) bump(ink, hex(cs.color), own.length)
      bump(families, cs.fontFamily.split(',')[0].replace(/["']/g, '').trim(), own.length)
    }
    const bg = hex(cs.backgroundColor); if (bg) bump(fills, bg, Math.min(r.width, vw) * Math.min(r.height, 4000))
    if (parseFloat(cs.borderTopWidth) > 0 && cs.borderTopStyle !== 'none') bump(borders, `${num(cs.borderTopWidth)}px ${hex(cs.borderTopColor)}`)
    if (cs.borderRadius !== '0px') bump(radii, cs.borderRadius)
    if (cs.boxShadow !== 'none') bump(shadows, cs.boxShadow.slice(0, 140))
    if (cs.backgroundImage.includes('gradient')) bump(gradients, cs.backgroundImage.slice(0, 200))
    if (cs.transitionDuration !== '0s' && /^(a|button|input|summary|select|textarea)$/i.test(el.tagName) || (cs.cursor === 'pointer' && cs.transitionDuration !== '0s')) {
      bump(transitions, `${cs.transitionProperty} ${cs.transitionDuration} ${cs.transitionTimingFunction}`.slice(0, 160))
    }
    if (cs.display.includes('flex') || cs.display.includes('grid')) if (cs.gap !== 'normal' && cs.gap !== '0px') bump(gaps, cs.rowGap)
    if (cs.maxWidth !== 'none' && r.width > 300) bump(widths, `max-width ${cs.maxWidth}`)
    if (parseFloat(cs.paddingTop) > 0) bump(gaps, `pad ${cs.paddingTop}`)
  }
  const keyframes = [], rootVars = {}, importLinks = [], seenFrames = new Set()
  const usedAnims = new Set(els.map((e) => getComputedStyle(e).animationName).filter((n) => n && n !== 'none'))
  for (const sheet of document.styleSheets) {
    let rules; try { rules = sheet.cssRules } catch { if (sheet.href) importLinks.push(sheet.href); continue }
    const walk = (list) => {
      for (const rule of list) {
        if (rule.type === CSSRule.KEYFRAMES_RULE && usedAnims.has(rule.name) && !seenFrames.has(rule.name.replace(/\d+/g, 'N'))) { seenFrames.add(rule.name.replace(/\d+/g, 'N')); keyframes.push(`@keyframes ${rule.name} { ${rule.cssText.slice(rule.cssText.indexOf('{') + 1).replace(/\s+/g, ' ').slice(0, 260)}`) }
        else if (rule.type === CSSRule.STYLE_RULE && /^(:root|html|body)$/.test(rule.selectorText)) {
          for (const p of rule.style) if (p.startsWith('--') && Object.keys(rootVars).length < 60) rootVars[p] = rule.style.getPropertyValue(p).trim().slice(0, 80)
        } else if (rule.cssRules) walk(rule.cssRules)
      }
    }
    walk(rules)
  }
  const faces = [...document.fonts].filter((f) => f.status === 'loaded').map((f) => `${f.family.replace(/["']/g, '')} ${f.weight} ${f.style}`)
  const first = document.elementsFromPoint(vw / 2, vh / 2).slice(0, 4).map((e) => e.tagName.toLowerCase())
  const heavy = [...document.querySelectorAll('canvas,video,iframe')].filter((e) => e.getBoundingClientRect().top < vh && e.getBoundingClientRect().width > vw * 0.4).map((e) => e.tagName.toLowerCase())
  const actions = [...document.querySelectorAll('a,button,[role=button]')].map((el) => ({ el, r: el.getBoundingClientRect() }))
    .filter(({ r }) => r.width > 30 && r.height > 18 && r.top >= 0 && r.bottom <= vh && r.left >= 0 && r.right <= vw)
    .slice(0, 40).map(({ el, r }) => ({ text: (el.textContent || '').trim().slice(0, 40), x: r.x, y: r.y, w: r.width, h: r.height, tag: el.tagName.toLowerCase(), bg: getComputedStyle(el).backgroundColor, color: getComputedStyle(el).color }))
  return {
    page: { title: document.title.slice(0, 120), width: vw, scrollHeight: document.documentElement.scrollHeight, lang: document.documentElement.lang },
    fontFamilies: top(families, 6), loadedFaces: faces.slice(0, 30),
    typeStyles: top(types, 14).map(([k, t]) => { const [family, size, weight, lh, ls, tt] = k.split('|'); return { family, size: +size, weight, lineHeight: lh, tracking_px: +ls, transform: tt, uses: top(t.uses, 3).map(([u]) => u), chars: t.sample.length } }),
    ink: top(ink, 8), fills: top(fills, 10), borders: top(borders, 6), radii: top(radii, 6), shadows: top(shadows, 5), gradients: top(gradients, 4),
    spacing: top(gaps, 10), widths: top(widths, 5), transitions: top(transitions, 6), keyframes: keyframes.slice(0, 8), rootVars,
    warnings: [...(heavy.length ? [`first screen holds ${[...new Set(heavy)].join('/')}: measure it as an image`] : []), ...(importLinks.length ? [`stylesheets not readable (cross-origin): ${importLinks.slice(0, 3).join(', ')}`] : [])],
    firstScreenAtCentre: first, actions,
  }
}

async function site(url, out) {
  if (!/^https?:\/\//.test(url)) fail('site: give an http(s) url')
  const guard = guardFromEnv()
  const first = await guard.check(url)
  if (!first.ok) fail(`refusing ${first.host ?? url}: ${first.reason}. Set MEASURE_ALLOW_PRIVATE=1 to measure your own dev server.`)
  mkdirSync(out, { recursive: true })
  const browser = await launch()
  let page, done = false
  try {
    page = await browser.page()
    await page.send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false })
    await page.goto(url); await sleep(1800); await page.assertClean()
    await page.eval(() => { // accept an obvious consent banner
      const b = [...document.querySelectorAll('button,a,[role=button]')].find((e) => /^(accept all|accept|allow all|agree|i agree|accepteer alles|alles accepteren|accepteren|akkoord|ok|got it)$/i.test((e.textContent || '').trim()))
      if (b) b.click()
    })
    await sleep(900); await page.assertClean()
    const digest = await page.eval(pageDigest)
    const slices = Math.min(6, Math.ceil(digest.page.scrollHeight / 900))
    for (let i = 0; i < slices; i++) await page.shot(join(out, `desktop-${i + 1}.png`), { x: 0, y: i * 900, width: 1440, height: Math.min(900, digest.page.scrollHeight - i * 900) })
    // hover states of the first screen's actions: rest and hovered, with their transition
    const hovers = []
    const seen = new Set()
    for (const a of digest.actions) {
      if (/^skip/i.test(a.text) || !a.text) continue
      const key = `${a.tag}|${a.bg}|${a.color}`; if (seen.has(key) || hovers.length >= 3) continue; seen.add(key)
      const at = () => page.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: a.x + a.w / 2, y: a.y + a.h / 2 })
      await page.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: 2, y: 2 }); await sleep(450)
      const get = () => page.eval((x, y) => { const el = document.elementFromPoint(x, y); if (!el) return null; const c = getComputedStyle(el); return { color: c.color, background: c.backgroundColor, border: c.borderTopColor, transform: c.transform, opacity: c.opacity, boxShadow: c.boxShadow.slice(0, 100), transition: `${c.transitionProperty} ${c.transitionDuration} ${c.transitionTimingFunction}`.slice(0, 120) } }, a.x + a.w / 2, a.y + a.h / 2)
      const rest = await get(); const clip = { x: Math.max(0, a.x - 12), y: Math.max(0, a.y - 12), width: a.w + 24, height: a.h + 24 }
      await page.shot(join(out, `hover-${hovers.length + 1}-rest.png`), clip)
      await at(); await sleep(450)
      const hot = await get(); await page.shot(join(out, `hover-${hovers.length + 1}-hover.png`), clip)
      hovers.push({ text: a.text, tag: a.tag, rest, hover: hot, changed: rest && hot ? Object.keys(rest).filter((k) => k !== 'transition' && rest[k] !== hot[k]) : [] })
    }
    // phone: first two screens
    await page.send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true })
    await page.goto(url); await sleep(1500); await page.assertClean()
    for (let i = 0; i < 2; i++) await page.shot(join(out, `phone-${i + 1}.png`), { x: 0, y: i * 844, width: 390, height: 844 })
    delete digest.actions
    await page.assertClean()
    if (browser.proxy.blocked.length) digest.warnings.push(`refused ${browser.proxy.blocked.length} request(s) to private or local addresses: ${[...new Set(browser.proxy.blocked)].slice(0, 5).join(', ')}`)
    const result = { url, digest, hovers, files: { desktop: slices, phone: 2 } }
    writeFileSync(join(out, 'digest.json'), JSON.stringify(result, null, 2))
    writeFileSync(join(out, 'digest.md'), render(result))
    console.log(render(result)); console.log(`\nfiles in ${out}: desktop-1..${slices}.png, phone-1..2.png, hover-N-rest|hover.png, digest.json`)
    done = true
  } finally {
    await browser.close()
    if (!done) for (const f of page?.written ?? []) try { rmSync(f, { force: true }) } catch {} // nothing from a refused page stays behind
  }
}

function render({ url, digest: d, hovers }) {
  const l = (title, rows) => rows.length ? `\n## ${title}\n${rows.map((r) => `- ${r}`).join('\n')}` : ''
  return [`# ${d.page.title || url}  (${url})`, `page ${d.page.width}px wide, ${d.page.scrollHeight}px tall, lang "${d.page.lang}"`,
    l('Fonts', [...d.fontFamilies.map(([f, n]) => `${f}  (${n} characters)`), ...(d.loadedFaces.length ? [`loaded faces: ${d.loadedFaces.join('; ')}`] : [])]),
    l('Type styles (most text first)', d.typeStyles.map((t) => `${t.family} ${t.weight} ${t.size}/${t.lineHeight} tracking ${t.tracking_px}px${t.transform !== 'none' ? ' ' + t.transform : ''} · ${t.uses.join(',')} · a line of ${t.chars} characters`)),
    l('Ink (by characters)', d.ink.map(([c, n]) => `${c}  ${n}`)), l('Fills (by area)', d.fills.map(([c, n]) => `${c}  ${Math.round(n)}`)),
    l('Borders', d.borders.map(([c, n]) => `${c}  x${n}`)), l('Radii', d.radii.map(([c, n]) => `${c}  x${n}`)),
    l('Shadows', d.shadows.map(([c, n]) => `${c}  x${n}`)), l('Gradients', d.gradients.map(([c, n]) => `${c}  x${n}`)),
    l('Spacing and widths', [...d.spacing, ...d.widths].map(([c, n]) => `${c}  x${n}`)),
    l('Transitions', d.transitions.map(([c, n]) => `${c}  x${n}`)), l('Keyframes in use', d.keyframes),
    l('Root variables', Object.entries(d.rootVars).map(([k, v]) => `${k}: ${v}`)),
    l('Hover states', hovers.map((h) => `"${h.text}" (${h.tag}) changes ${h.changed.join(', ') || 'nothing'}; rest ${JSON.stringify(h.rest)} → hover ${JSON.stringify(h.hover)}`)),
    l('Warnings', d.warnings)].join('\n')
}

// ---------------------------------------------------------------- image

const MIME = { '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.gif': 'image/gif', '.avif': 'image/avif', '.bmp': 'image/bmp' }
function dataUrl(file) {
  if (!existsSync(file)) fail(`no such file: ${file}`)
  if (statSync(file).size > 40 * 1024 * 1024) fail('file over 40 MB')
  const mime = MIME[extname(file).toLowerCase()]
  if (!mime) fail(`not an image I can read (${extname(file)}); use png, jpg, webp, gif, avif`)
  return `data:${mime};base64,${readFileSync(file).toString('base64')}`
}
/** Runs in the page: loads the image, returns a helper-bound canvas context in window.__m. */
const loadImage = (url) => new Promise((res, rej) => {
  const img = new Image(); img.onload = () => { const c = document.createElement('canvas'); c.width = img.naturalWidth; c.height = img.naturalHeight; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(img, 0, 0); window.__m = { img, c, x }; res({ w: c.width, h: c.height }) }
  img.onerror = () => rej(new Error('image could not be decoded')); img.src = url
})

async function withImage(file, fn) {
  const browser = await launch()
  try {
    const page = await browser.page()
    await page.goto('about:blank')
    const size = await page.eval(loadImage, dataUrl(resolve(file)))
    return await fn(page, size)
  } finally { await browser.close() }
}

async function image(file, out) {
  mkdirSync(out, { recursive: true })
  await withImage(file, async (page, size) => {
    const palette = await page.eval(() => {
      const { c, x } = window.__m, step = Math.max(1, Math.floor(Math.sqrt((c.width * c.height) / 90000)))
      const d = x.getImageData(0, 0, c.width, c.height).data, buckets = new Map(); let total = 0
      for (let y = 0; y < c.height; y += step) for (let xx = 0; xx < c.width; xx += step) {
        const i = (y * c.width + xx) * 4; if (d[i + 3] < 128) continue
        const k = ((d[i] >> 3) << 10) | ((d[i + 1] >> 3) << 5) | (d[i + 2] >> 3)
        const b = buckets.get(k) ?? { n: 0, r: 0, g: 0, b: 0 }; b.n++; b.r += d[i]; b.g += d[i + 1]; b.b += d[i + 2]; buckets.set(k, b); total++
      }
      const list = [...buckets.values()].map((b) => ({ n: b.n, rgb: [b.r / b.n, b.g / b.n, b.b / b.n] })).sort((a, b) => b.n - a.n), out = []
      for (const b of list) { // merge near colours into the larger one
        const near = out.find((o) => Math.hypot(o.rgb[0] - b.rgb[0], o.rgb[1] - b.rgb[1], o.rgb[2] - b.rgb[2]) < 36)
        if (near) near.n += b.n; else out.push({ ...b })
      }
      const hex = (v) => '#' + v.map((q) => Math.round(q).toString(16).padStart(2, '0')).join('')
      return out.sort((a, b) => b.n - a.n).slice(0, 10).map((o) => ({ hex: hex(o.rgb), share: Math.round((o.n / total) * 1000) / 10 }))
    })
    // grid.png: the image with a labelled pixel grid, at most 1600 px wide
    const grid = await page.eval(() => {
      const { img } = window.__m, scale = Math.min(1, 1600 / img.naturalWidth), W = Math.round(img.naturalWidth * scale), H = Math.round(img.naturalHeight * scale)
      const c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d'); x.drawImage(img, 0, 0, W, H)
      const nice = [10, 20, 25, 50, 100, 200, 250, 500, 1000], target = Math.max(img.naturalWidth, img.naturalHeight) / 12, gap = nice.find((n) => n >= target) ?? 1000
      x.font = '11px monospace'; x.lineWidth = 1
      for (let p = 0; p <= img.naturalWidth; p += gap) { const px = Math.round(p * scale) + 0.5; x.strokeStyle = 'rgba(255,0,200,.55)'; x.beginPath(); x.moveTo(px, 0); x.lineTo(px, H); x.stroke(); x.fillStyle = '#000'; x.fillRect(px + 2, 2, String(p).length * 7 + 4, 14); x.fillStyle = '#ff5ad6'; x.fillText(p, px + 4, 13) }
      for (let p = 0; p <= img.naturalHeight; p += gap) { const py = Math.round(p * scale) + 0.5; x.strokeStyle = 'rgba(0,200,255,.55)'; x.beginPath(); x.moveTo(0, py); x.lineTo(W, py); x.stroke(); x.fillStyle = '#000'; x.fillRect(2, py + 2, String(p).length * 7 + 4, 14); x.fillStyle = '#5ad6ff'; x.fillText(p, 4, py + 13) }
      return { png: c.toDataURL('image/png').split(',')[1], gap, scale }
    })
    writeFileSync(join(out, 'grid.png'), Buffer.from(grid.png, 'base64'))
    const result = { file: basename(file), width: size.w, height: size.h, grid: { everyPx: grid.gap, shownAtScale: Math.round(grid.scale * 1000) / 1000 }, palette }
    writeFileSync(join(out, 'palette.json'), JSON.stringify(result, null, 2))
    console.log(JSON.stringify(result, null, 2)); console.log(`\nfiles in ${out}: grid.png (pink lines x, blue lines y, labels in source pixels), palette.json`)
  })
}

async function crop(file, rect, outFile) {
  const [x, y, w, h] = (rect ?? '').split(',').map(Number)
  if ([x, y, w, h].some((n) => !Number.isFinite(n)) || w < 1 || h < 1) fail('crop: give x,y,w,h as numbers, e.g. 120,40,300,80')
  if (!outFile) fail('crop: give an output file (.png)')
  await withImage(file, async (page, size) => {
    if (x < 0 || y < 0 || x + w > size.w || y + h > size.h) fail(`crop outside the image (${size.w}x${size.h})`)
    const png = await page.eval((x, y, w, h) => {
      const { c } = window.__m, k = Math.max(1, Math.min(8, Math.floor(1200 / Math.max(w, h))))
      const o = document.createElement('canvas'); o.width = w * k; o.height = h * k; const q = o.getContext('2d'); q.imageSmoothingEnabled = false
      q.drawImage(c, x, y, w, h, 0, 0, w * k, h * k); return o.toDataURL('image/png').split(',')[1]
    }, x, y, w, h)
    mkdirSync(resolve(outFile, '..'), { recursive: true })
    writeFileSync(outFile, Buffer.from(png, 'base64')); console.log(`wrote ${outFile} (crop ${w}x${h} at ${x},${y} of ${size.w}x${size.h})`)
  })
}

async function pick(file, points) {
  const pts = points.map((p) => p.split(',').map(Number))
  if (!pts.length || pts.some((p) => p.length !== 2 || p.some((n) => !Number.isFinite(n)))) fail('pick: give points as x,y x,y …')
  await withImage(file, async (page, size) => {
    const rows = await page.eval((pts) => pts.map(([x, y]) => {
      const { c, x: q } = window.__m; if (x < 0 || y < 0 || x >= c.width || y >= c.height) return { x, y, error: 'outside the image' }
      const [r, g, b, a] = q.getImageData(x, y, 1, 1).data
      return { x, y, hex: '#' + [r, g, b].map((v) => v.toString(16).padStart(2, '0')).join(''), rgb: `${r},${g},${b}`, alpha: a }
    }), pts)
    console.log(JSON.stringify({ size, pixels: rows }, null, 2))
  })
}

// ---------------------------------------------------------------- fetch

/** Downloads a media URL (from an Apify dataset, say) through the same guard as the browser: https only, resolved and judged here. */
async function download(url, file) {
  if (!url || !file) fail('fetch: give an https url and an output file')
  try {
    const r = await guardedFetch(url, file, guardFromEnv())
    console.log(JSON.stringify({ file, bytes: r.bytes, type: r.type }))
  } catch (e) { rmSync(file, { force: true }); fail(e.message) }
}

// ---------------------------------------------------------------- main

const [cmd, ...args] = process.argv.slice(2)
const usage = 'usage: measure.mjs site <url> <outdir> | image <file> <outdir> | crop <file> x,y,w,h <out.png> | pick <file> x,y [x,y …] | fetch <https-url> <out-file>'
if (!cmd || !args.length) fail(usage)
const run = { site: () => site(args[0], resolve(args[1] ?? 'measure-out')), image: () => image(args[0], resolve(args[1] ?? 'measure-out')), crop: () => crop(args[0], args[1], args[2] && resolve(args[2])), pick: () => pick(args[0], args.slice(1)), fetch: () => download(args[0], args[1] && resolve(args[1])) }[cmd]
if (!run) fail(usage)
run().catch((e) => fail(e.message)).then(() => process.exit(0))
