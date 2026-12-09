# Measuring: what the script does and what to do without it

`scripts/measure.mjs` (Node 18+, no dependencies) drives any Chromium through its debugging pipe: Chrome, Edge,
Brave, Chromium, or the path in `CHROME_PATH`. It never installs anything. Chrome opens only the page you give it and what that page
loads (fonts, scripts, analytics); nothing else leaves your machine.

| Command | Output |
|---|---|
| `measure.mjs site <url> <dir>` | `desktop-1..6.png` (1440 px wide slices), `phone-1..2.png` (390 px at 2×), `hover-N-rest.png` / `hover-N-hover.png` for up to three actions of the first screen, `digest.md` and `digest.json` |
| `measure.mjs image <file> <dir>` | `grid.png` (the image with a labelled pixel grid; pink x, blue y, labels in source pixels), `palette.json` (up to ten colours with shares), size |
| `measure.mjs crop <file> x,y,w,h <out.png>` | the crop, enlarged with hard pixels (up to 8×) |
| `measure.mjs pick <file> x,y [x,y …]` | exact `#rrggbb` and `r,g,b` of each pixel |

The digest lists: fonts and loaded faces; type styles (family, size, weight, line, tracking, case, uses, the length of a typical line: never their text);
ink, fills (by area), borders, radii, shadows, gradients; spacing and widths; transitions; the `@keyframes` the page
really uses; root variables; hover states with their transition; warnings (a first screen that is canvas, video or
WebGL: measure it as an image; stylesheets that could not be read). The site is measured at 1440 × 900, scale 1: a
value is a CSS pixel. It accepts an obvious consent banner. Read every image, then the digest.

From pixels to CSS: divide by the image's scale (a 2880 px capture of a 1440 px page is 2×); font size ≈ cap height
÷ 0.7 for most sans faces (÷ 0.66 for wide ones; condensed faces: measure the cap height and keep it as a share of
the frame); line height = baseline to baseline. Colours of photos vary: take the palette's merged colours, and `pick`
only flat areas.

Fonts: name the face (digest, or the letterforms). Not free to use: the closest open-licence face, named under Swaps
and marked `≈` when chosen by eye. Never link or copy their font files.

## Without Chrome (claude.ai often has none)

Still do the job, and say which values were read by eye.

- **Image or video frame:** look at it directly; get its pixel size (`sips -g pixelWidth -g pixelHeight`, `ffprobe`,
  or `identify`); crop and enlarge with `ffmpeg -i in.png -vf "crop=w:h:x:y,scale=iw*4:ih*4:flags=neighbor" out.png`
  when ffmpeg exists. Mark eyed values `≈` in the rules.
- **URL:** fetch the HTML and its stylesheets and read fonts, colours, radii and timings from the CSS (custom
  properties first); ask the user for a screenshot to see the composition.
- **No ffmpeg:** ask for screenshots at the moments that matter (first second, a title, a text card, the end) and for
  the length; cut rhythm is then an estimate from the user.
- **Check:** the render (`gimc.canvas_render_html_card`) is the check; read the rules against it one by one.

## Then compare

Put each piece beside the same part of the source and fix the first difference you see, then the next, in this order:
size and weight of the largest type, line height and tracking, ink levels, hairlines and radii, spacing, states and
timing. Stop when, apart from the words, the two are interchangeable. `Toepassing` has no source: check it against the
rules, one by one.

## Safety of the script
All traffic of Chrome goes through one small proxy that `measure.mjs` starts (`netguard.mjs`): pages, redirects,
subresources, iframes, Workers and SharedWorkers, WebSockets (`ws`/`wss`), everything. The proxy resolves every host
itself, judges the resolved address and connects to exactly that address. DNS answers that change afterwards (rebinding)
therefore cannot matter, and nothing leaves Chrome except through that one rule. Judged as blocked: loopback, private,
link-local (cloud metadata), CGNAT, documentation, multicast and reserved ranges, after normalising the address
(IPv4-mapped `::ffff:127.0.0.1`, NAT64, 6to4 and numeric forms such as `2130706433` count as the IPv4 address inside
them); a host counts as private when any of its answers is. Chrome does no DNS of its own, and WebRTC may send no UDP outside the proxy
(`webrtc.ip_handling_policy` in the profile's Preferences; the command-line flag alone is not enough). A main document that was refused, or that did not load, stops the run and removes its files; a refused
subresource is listed under Warnings. Remaining: a public site can still ask for any public address, as any browser
does.

Your own dev server: `MEASURE_ALLOW_ORIGIN=localhost:3000` (that host and port only) or `MEASURE_ALLOW_PRIVATE=1`
(everything). Chrome runs with its sandbox; only as root (some containers) or with `MEASURE_NO_SANDBOX=1` it runs
without. Chrome and its profile folder are removed at the end of every run, also after an error or a signal.

## Downloading a media URL (`M fetch`)
`M fetch <https-url> <out-file>` downloads one file through the same rule: https only, the host resolved and judged
by the script, redirects (at most 3) judged the same way, no credentials in the URL, at most 300 MB. Use it, not `curl`,
for every media URL that comes from a dataset or a user: a scraper can return `http://169.254.169.254/…` or a LAN
address as a "video URL". It prints `{file, bytes, type}`; a refusal exits non-zero and leaves no file.
