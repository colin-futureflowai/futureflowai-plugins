/* eslint-disable @typescript-eslint/no-unused-vars -- copy-paste helpers: each is used by the model, not here */
// Copy-paste helpers for `gimc_execute`: they turn the measured taste `t` into the HTML of the fixed cards.
// Plain functions, no scripts in the cards they make (the board shows HTML cards without scripts).
// Paste this block at the top of the execute code, then build `steps` (see board.md). Nothing here calls Sales First System.
//
// t = {
//   v: 1, source: { kind, url, title }, mode: 'copy' | 'restyle', purpose, measured: 'script' | 'eye',
//   feels: 'dense and technical; …', rules: ['…'], swaps: ['Berkeley Mono → JetBrains Mono'], avoid: ['…'],
//   values: { '--taste-ground': '#08090a', '--taste-ink': '#f7f8f8', … '--taste-sans': "'Inter', sans-serif" },
//   colors: [{ hex, role, share /* % of the page */, where }],
//   fonts: [{ family, role, swap?: 'open face used instead', gfont?: 'Google Fonts family name', weights: [{ w: 510, use: 'headings' }] }],
//   scale: [{ role, family, weight, size, line, tracking /* em */, sample /* YOUR OWN new line, never the source's text */, transform? }],
//   lang: 'nl' | 'en' (default 'nl'): the language of all card text; another language → translate `LABELS` below.
//   paletteByType?: [{ type: 'title card', share: 12 /* % of running time */, colors: [{ hex, share }] }]  (video)
// }
// Labels in card text, and `T`: card titles, frame names, board name and the closing prompt, all in the user's language.
const LABELS = {
  nl: { rules: 'Regels en waarden', swaps: 'Vervangers', swapsNone: 'geen', avoid: 'Vermijd', values: 'Waarden', palette: 'Palette', fonts: 'Fonts', scale: 'Type scale', swap: 'vervanger', alphabet: 'De snelle bruine vos springt over de luie hond', sample: 'Een regel nieuwe tekst', theirs: 'Dit doen zij', ours: 'Zo zouden wij het doen', total: 'Gewogen totaal', time: 'van de tijd', rhythm: 'ritme', cuts: 'sneden' },
  en: { rules: 'Rules and values', swaps: 'Swaps', swapsNone: 'none', avoid: 'Avoid', values: 'Values', palette: 'Palette', fonts: 'Fonts', scale: 'Type scale', swap: 'swap', alphabet: 'The quick brown fox jumps over the lazy dog', sample: 'A line of new text', theirs: 'What they do', ours: 'How we would do it', total: 'Weighted total', time: 'of the time', rhythm: 'rhythm', cuts: 'cuts' },
}
const lab = (t) => LABELS[t.lang] ?? LABELS.nl
// Titles and names are in the user's language; nothing looks a card up by its title (find `data.taste` instead).
const T = {
  nl: { board: (n) => `Stijl · ${n}`, frames: ['1 · Bron', '2 · Basis', '3 · Signature', '4 · Elementen', '5 · Voorstellen'], rules: 'Basis · Regels en waarden', palette: 'Basis · Palette', fonts: 'Basis · Fonts', scale: 'Basis · Type scale', source: 'Bron', goal: 'Doel', proof: (what, s) => `Bewijs · ${what} · ${s} s`, proposal: (p) => `Voorstel · ${p}`, application: 'Toepassing', close: (n) => `bouw in de stijl van de Basis-kaart op bord Stijl · ${n}` },
  en: { board: (n) => `Style · ${n}`, frames: ['1 · Source', '2 · Base', '3 · Signature', '4 · Elements', '5 · Proposals'], rules: 'Base · Rules and values', palette: 'Base · Palette', fonts: 'Base · Fonts', scale: 'Base · Type scale', source: 'Source', goal: 'Goal', proof: (what, s) => `Proof · ${what} · ${s} s`, proposal: (p) => `Proposal · ${p}`, application: 'Application', close: (n) => `build in the style of the Base card on board Style · ${n}` },
}
const titles = (t) => T[t.lang] ?? T.nl
// Hex is compared in lower case (`#FFF` vs `#fff` must be one colour).
const hx = (h) => String(h).toLowerCase()
// Shares that add up to exactly 100 (largest remainder). Use for every palette bar.
const normShares = (xs) => { const tot = xs.reduce((a, b) => a + b, 0) || 1; const raw = xs.map((x) => (x / tot) * 100); const fl = raw.map(Math.floor); let rest = 100 - fl.reduce((a, b) => a + b, 0); raw.map((r, i) => [r - fl[i], i]).sort((a, b) => b[0] - a[0]).forEach(([, i]) => { if (rest-- > 0) fl[i]++ }); return fl }
// Weighted total over shot types: each colour's share = Σ (type share × colour share in that type), summing to 100.
const weightedColors = (types) => { const m = new Map(); types.forEach((ty) => ty.colors.forEach((c) => m.set(hx(c.hex), (m.get(hx(c.hex)) ?? 0) + (ty.share / 100) * c.share))); const e = [...m.entries()].sort((a, b) => b[1] - a[1]); const sh = normShares(e.map(([, v]) => v)); return e.map(([hex], i) => ({ hex, share: sh[i] })) }
// Never wider than the frame minus 80 px (else "Het kader is vol"); height from the content.
const fitW = (frameW, want) => Math.min(want, frameW - 80)
const fitH = (contentH, w, viewportW) => Math.ceil(contentH * (w / viewportW))
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]))
const rootVars = (v) => Object.entries(v).map(([k, x]) => `${k}:${x}`).join(';')
const gfonts = (t) => {
  const fams = t.fonts.filter((f) => f.gfont).map((f) => `family=${encodeURIComponent(f.gfont).replace(/%20/g, '+')}:wght@${[...new Set(f.weights.map((x) => x.w))].sort((a, b) => a - b).join(';')}`)
  return fams.length ? `<link rel="stylesheet" href="https://fonts.googleapis.com/css2?${fams.join('&')}&display=swap">` : ''
}
// One self-contained page in the source's taste. `css` and `body` are yours (signature, elements, motion).
const doc = (t, css, body) => `<!doctype html><html><head><meta charset="utf-8">${gfonts(t)}<style>:root{${rootVars(t.values)}}*{box-sizing:border-box;margin:0}html{background:var(--taste-ground)}body{color:var(--taste-ink);font:400 15px/1.5 var(--taste-sans,system-ui);padding:28px}.cap{font:500 11px/1.2 ui-monospace,monospace;letter-spacing:.08em;text-transform:uppercase;color:var(--taste-ink-soft,#888);margin-bottom:14px}${css}</style></head><body>${body}</body></html>`
// Motion: pure CSS, always with the reduced-motion rule (shows the end state).
const motion = (name, keyframes, rule) => `@keyframes ${name}{${keyframes}}${rule}@media(prefers-reduced-motion:reduce){*{animation:none!important}}`

const rulesCard = (t) => doc(t, `.r{padding:9px 0;border-top:1px solid var(--taste-line,#333);font-size:14px}.f{font-size:20px;line-height:1.3;margin-bottom:18px}.k{color:var(--taste-ink-soft,#888)}.v{display:flex;justify-content:space-between;gap:12px;font:12px ui-monospace,monospace;padding:4px 0}.v i{display:inline-block;width:11px;height:11px;border-radius:3px;margin-right:8px;vertical-align:-1px;border:1px solid rgba(128,128,128,.4)}`,
  `<div class="cap">${lab(t).rules}</div><div class="f">${esc(t.feels)}</div>${t.rules.map((r) => `<div class="r">${esc(r)}</div>`).join('')}` +
  `<div class="r"><span class="k">${lab(t).swaps}</span> ${esc(t.swaps?.length ? t.swaps.join('; ') : lab(t).swapsNone)}</div><div class="r"><span class="k">${lab(t).avoid}</span> ${esc((t.avoid ?? []).join('; '))}</div>` +
  `<div class="cap" style="margin-top:22px">${lab(t).values}</div>${Object.entries(t.values).map(([k, x]) => `<div class="v"><span>${/^(#|rgb)/.test(x) ? `<i style="background:${x}"></i>` : ''}${k}</span><span>${esc(x)}</span></div>`).join('')}`)

// One bar of colours (flex shares) with an optional label. Video: pass `t.paletteByType` for one bar per shot type
// plus the weighted total; shares are normalised to 100 so the numbers on the card always add up.
const paletteCard = (t) => {
  const bar = (cols, label, h = 150) => { const sh = normShares(cols.map((c) => c.share || 0.8)); return `${label ? `<div class="bl">${label}</div>` : ''}<div class="s" style="height:${h}px">${cols.map((c, i) => `<div style="flex:${sh[i] || 0.8};background:${c.hex}"></div>`).join('')}</div>` }
  const L = lab(t)
  const types = t.paletteByType
  const cols = types ? weightedColors(types) : t.colors.map((c, i) => ({ ...c, share: normShares(t.colors.map((x) => x.share || 0.8))[i] }))
  const total = types ? `<div class="cap" style="margin-top:6px">${L.total}</div>${bar(cols, '', 56)}` : ''
  const perType = types ? types.map((ty) => bar(ty.colors, `${esc(ty.type)} · ${ty.share}% ${L.time}`, 38)).join('<div style="height:8px"></div>') + '<div style="height:12px"></div>' : ''
  const rows = types ? t.colors.map((c) => ({ ...c, share: cols.find((x) => x.hex === hx(c.hex))?.share ?? c.share })) : t.colors.map((c, i) => ({ ...c, share: cols[i].share }))
  return doc(t, `.s{display:flex;border-radius:var(--taste-radius,6px);overflow:hidden;border:1px solid var(--taste-line,#333)}.s div{min-width:6px}.bl{font:500 11px ui-monospace,monospace;color:var(--taste-ink-soft,#888);margin:0 0 4px}.row{display:grid;grid-template-columns:14px 70px 1fr;gap:10px;align-items:center;padding:7px 0;border-top:1px solid var(--taste-line,#333);font-size:13px}.row i{width:14px;height:14px;border-radius:3px;border:1px solid rgba(128,128,128,.4)}.row b{font:500 12px ui-monospace,monospace}.row span{color:var(--taste-ink-soft,#888)}`,
    `<div class="cap">${L.palette}</div>${perType}${types ? total : bar(cols, '')}<div style="height:16px"></div>` +
    rows.map((c) => `<div class="row"><i style="background:${c.hex}"></i><b>${c.hex}</b><span>${esc(c.role)} · ${esc(c.where ?? '')}${c.share ? ` · ${c.share}%` : ''}</span></div>`).join(''))
}

// Rhythm of a video: the whole duration as a bar, cuts as ticks, the burst regions as clearly filled bands with their
// label inside the bar (never a faint hatch). { duration: 89, cuts: [4.27, …], regions: [{ from: 29, to: 35.4, label: 'reeks' }] }
// (`region` for a single one still works.)
const rhythmBar = (t, { duration, cuts, region, regions }) => {
  const pc = (x) => `${((x / duration) * 100).toFixed(2)}%`
  const rs = regions ?? (region ? [region] : [])
  // the filled band sits in the bar; its label sits above it (three rows, so neighbours do not collide), with a leader line
  const labels = rs.map((r, i) => { const right = r.from / duration > 0.6; const side = right ? `right:calc(100% - ${pc(r.to)});border-right:2px solid var(--taste-accent,#ff5a1f);padding-right:4px;text-align:right` : `left:${pc(r.from)};border-left:2px solid var(--taste-accent,#ff5a1f);padding-left:4px`; return `<div style="position:absolute;${side};top:${(i % 3) * 15}px;font:600 10px ui-monospace,monospace;color:var(--taste-ink,#fff);white-space:nowrap;height:${45 - (i % 3) * 15}px">${esc(r.label ?? lab(t).rhythm)} · ${r.from}–${r.to} s</div>` }).join('')
  const bands = rs.map((r) => `<div style="position:absolute;left:${pc(r.from)};width:${((r.to - r.from) / duration * 100).toFixed(2)}%;min-width:4px;top:0;bottom:0;background:var(--taste-accent,#ff5a1f);border-radius:3px"></div>`).join('')
  const ticks = cuts.map((c) => `<i style="position:absolute;left:${pc(c)};top:0;bottom:0;width:2px;margin-left:-1px;background:var(--taste-ink,#fff);opacity:.6"></i>`).join('')
  return `<div style="position:relative;height:49px">${labels}</div><div style="position:relative;height:56px;border:1px solid var(--taste-line,#333);border-radius:var(--taste-radius,6px);background:rgba(128,128,128,.12)">${ticks}${bands}</div><div style="display:flex;justify-content:space-between;font:11px ui-monospace,monospace;color:var(--taste-ink-soft,#888);margin-top:6px"><span>0 s</span><span>${cuts.length} ${lab(t).cuts}</span><span>${duration} s</span></div>`
}

const fontsCard = (t) => doc(t, `.fam{padding:18px 0;border-top:1px solid var(--taste-line,#333)}.aa{font-size:64px;line-height:1}.w{font-size:15px;margin-top:6px}.w span{font:11px ui-monospace,monospace;color:var(--taste-ink-soft,#888);margin-left:10px}`,
  `<div class="cap">${lab(t).fonts}</div>` + t.fonts.map((f) => { const ff = `'${f.gfont ?? f.family}',${f.role === 'mono' ? 'monospace' : 'sans-serif'}`; return `<div class="fam" style="font-family:${ff}"><div class="cap" style="font-family:ui-monospace,monospace">${esc(f.family)} · ${esc(f.role)}${f.swap ? ` · ${lab(t).swap}: ${esc(f.swap)}` : ''}</div><div class="aa">Aa</div><div class="w" style="font-weight:400">ABCDEFGHIJKLM abcdefghijklm 0123456789</div><div class="w" style="font-weight:400;opacity:.8">${lab(t).alphabet}</div>${f.weights.map((x) => `<div class="w" style="font-weight:${x.w}">${lab(t).alphabet.split(' ').slice(0, 4).join(' ')}<span>${x.w} · ${esc(x.use)}</span></div>`).join('')}</div>` }).join(''))

const typeScaleCard = (t) => doc(t, `.t{padding:12px 0;border-top:1px solid var(--taste-line,#333)}.l{font:11px ui-monospace,monospace;color:var(--taste-ink-soft,#888);margin-top:4px}`,
  `<div class="cap">${lab(t).scale}</div>` + t.scale.map((s) => `<div class="t"><div style="font:${s.weight} ${s.size}px/${s.line}px '${t.fonts.find((f) => f.family === s.family)?.gfont ?? s.family}',sans-serif;letter-spacing:${s.tracking}em;${s.transform ? `text-transform:${s.transform};` : ''}">${esc(s.sample ?? lab(t).sample)}</div><div class="l">${esc(s.role)} · ${s.weight} · ${s.size}/${s.line} · ${s.tracking}em</div></div>`).join(''))

// "Dit doen zij" next to "Zo zouden wij het doen". `theirs` is a REAL EXAMPLE in their look (the same sample text and
// structure as `ours`, never a bare line on black; pictures drawn in CSS/SVG), `ours` the proposal
// (the folder's brand wins when there is one: send the step with `use_brand: true` and the --brand-* variables apply; otherwise built from the values and rules).
const proposalCard = (t, { part, theirs, theirNote, ours, ourNote, why, css = '' }) => `<!doctype html><html><head><meta charset="utf-8">${gfonts(t)}<style>:root{${rootVars(t.values)}}*{box-sizing:border-box;margin:0}body{display:grid;grid-template-columns:1fr 1fr;font:400 14px/1.45 system-ui,sans-serif}.a,.b{padding:26px;display:flex;flex-direction:column;gap:14px}.a{background:var(--taste-ground);color:var(--taste-ink);font-family:var(--taste-sans,system-ui)}.b{background:var(--brand-color-surface,var(--brand-color-bg,#f6f5f1));color:var(--brand-color-text,#1a1a1a);font-family:var(--brand-font-body,system-ui,sans-serif)}.cap{font:600 11px/1.2 ui-monospace,monospace;letter-spacing:.08em;text-transform:uppercase;opacity:.65}.note{font-size:13px;opacity:.8}.why{font-size:13px;border-top:1px solid currentColor;padding-top:10px;opacity:.9}${css}</style></head><body>` +
  `<div class="a"><div class="cap">${lab(t).theirs} · ${esc(part)}</div><div>${theirs}</div><div class="note">${esc(theirNote)}</div></div>` +
  `<div class="b"><div class="cap">${lab(t).ours}</div><div>${ours}</div><div class="note">${esc(ourNote)}</div><div class="why">${esc(why)}</div></div></body></html>`

// Plan steps (set `const RUN = '…'` first). Frames get x/y; cards get `frame_id` and w/h and NO x/y (canvas):
// Sales First System places them in a grid in the frame and fits the frame to them. Frame x = previous x + previous w + 260.
const S = { skill: 'style-extractor' }
const frame = (ref, title, x, y, w, h) => ({ op: 'create_frame', ref, title, x, y, w, h, ...S, run_id: RUN })
const card = (ref, frameRef, title, body, html, w, h, vw, opts = {}) => ({ op: 'create_html_card', ref, title, body, html, format: 'page', viewport_width: vw, frame_id: frameRef, w, h, use_brand: false, ...S, run_id: RUN, ...opts })
