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
// }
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
  `<div class="cap">Regels en waarden</div><div class="f">${esc(t.feels)}</div>${t.rules.map((r) => `<div class="r">${esc(r)}</div>`).join('')}` +
  `<div class="r"><span class="k">Swaps</span> ${esc(t.swaps?.length ? t.swaps.join('; ') : 'none')}</div><div class="r"><span class="k">Avoid</span> ${esc((t.avoid ?? []).join('; '))}</div>` +
  `<div class="cap" style="margin-top:22px">Waarden</div>${Object.entries(t.values).map(([k, x]) => `<div class="v"><span>${/^(#|rgb)/.test(x) ? `<i style="background:${x}"></i>` : ''}${k}</span><span>${esc(x)}</span></div>`).join('')}`)

const paletteCard = (t) => doc(t, `.s{display:flex;height:150px;border-radius:var(--taste-radius,6px);overflow:hidden;border:1px solid var(--taste-line,#333)}.s div{min-width:6px}.row{display:grid;grid-template-columns:14px 70px 1fr;gap:10px;align-items:center;padding:7px 0;border-top:1px solid var(--taste-line,#333);font-size:13px}.row i{width:14px;height:14px;border-radius:3px;border:1px solid rgba(128,128,128,.4)}.row b{font:500 12px ui-monospace,monospace}.row span{color:var(--taste-ink-soft,#888)}`,
  `<div class="cap">Palette</div><div class="s">${t.colors.map((c) => `<div style="flex:${Math.max(c.share, 0.8)};background:${c.hex}"></div>`).join('')}</div><div style="height:16px"></div>` +
  t.colors.map((c) => `<div class="row"><i style="background:${c.hex}"></i><b>${c.hex}</b><span>${esc(c.role)} · ${esc(c.where ?? '')}${c.share ? ` · ${c.share}%` : ''}</span></div>`).join(''))

const fontsCard = (t) => doc(t, `.fam{padding:18px 0;border-top:1px solid var(--taste-line,#333)}.aa{font-size:64px;line-height:1}.w{font-size:15px;margin-top:6px}.w span{font:11px ui-monospace,monospace;color:var(--taste-ink-soft,#888);margin-left:10px}`,
  `<div class="cap">Fonts</div>` + t.fonts.map((f) => { const ff = `'${f.gfont ?? f.family}',${f.role === 'mono' ? 'monospace' : 'sans-serif'}`; return `<div class="fam" style="font-family:${ff}"><div class="cap" style="font-family:ui-monospace,monospace">${esc(f.family)} · ${esc(f.role)}${f.swap ? ` · swap: ${esc(f.swap)}` : ''}</div><div class="aa">Aa</div><div class="w" style="font-weight:400">ABCDEFGHIJKLM abcdefghijklm 0123456789</div>${f.weights.map((x) => `<div class="w" style="font-weight:${x.w}">The quick brown fox<span>${x.w} · ${esc(x.use)}</span></div>`).join('')}</div>` }).join(''))

const typeScaleCard = (t) => doc(t, `.t{padding:12px 0;border-top:1px solid var(--taste-line,#333)}.l{font:11px ui-monospace,monospace;color:var(--taste-ink-soft,#888);margin-top:4px}`,
  `<div class="cap">Type scale</div>` + t.scale.map((s) => `<div class="t"><div style="font:${s.weight} ${s.size}px/${s.line}px '${t.fonts.find((f) => f.family === s.family)?.gfont ?? s.family}',sans-serif;letter-spacing:${s.tracking}em;${s.transform ? `text-transform:${s.transform};` : ''}">${esc(s.sample ?? 'A line of new text')}</div><div class="l">${esc(s.role)} · ${s.weight} · ${s.size}/${s.line} · ${s.tracking}em</div></div>`).join(''))

// "Dit doen zij" next to "Zo zouden wij het doen". `theirs` is a small piece in their taste, `ours` the proposal
// (the folder's brand wins when there is one: send the step with `use_brand: true` and the --brand-* variables apply; otherwise built from the values and rules).
const proposalCard = (t, { part, theirs, theirNote, ours, ourNote, why, css = '' }) => `<!doctype html><html><head><meta charset="utf-8">${gfonts(t)}<style>:root{${rootVars(t.values)}}*{box-sizing:border-box;margin:0}body{display:grid;grid-template-columns:1fr 1fr;font:400 14px/1.45 system-ui,sans-serif}.a,.b{padding:26px;display:flex;flex-direction:column;gap:14px}.a{background:var(--taste-ground);color:var(--taste-ink);font-family:var(--taste-sans,system-ui)}.b{background:var(--brand-color-surface,var(--brand-color-bg,#f6f5f1));color:var(--brand-color-text,#1a1a1a);font-family:var(--brand-font-body,system-ui,sans-serif)}.cap{font:600 11px/1.2 ui-monospace,monospace;letter-spacing:.08em;text-transform:uppercase;opacity:.65}.note{font-size:13px;opacity:.8}.why{font-size:13px;border-top:1px solid currentColor;padding-top:10px;opacity:.9}${css}</style></head><body>` +
  `<div class="a"><div class="cap">Dit doen zij · ${esc(part)}</div><div>${theirs}</div><div class="note">${esc(theirNote)}</div></div>` +
  `<div class="b"><div class="cap">Zo zouden wij het doen</div><div>${ours}</div><div class="note">${esc(ourNote)}</div><div class="why">${esc(why)}</div></div></body></html>`

// Plan steps (set `const RUN = '…'` first). Frames get x/y; cards get `frame_id` and w/h and NO x/y (canvas):
// Sales First System places them in a grid in the frame and fits the frame to them. Frame x = previous x + previous w + 260.
const S = { skill: 'style-extractor' }
const frame = (ref, title, x, y, w, h) => ({ op: 'create_frame', ref, title, x, y, w, h, ...S, run_id: RUN })
const card = (ref, frameRef, title, body, html, w, h, vw, opts = {}) => ({ op: 'create_html_card', ref, title, body, html, format: 'page', viewport_width: vw, frame_id: frameRef, w, h, use_brand: false, ...S, run_id: RUN, ...opts })
