# The style board: layout, plans, data

One board per source, named "Stijl · <source name>" (in the user's language), in the folder of the work. Card titles and frame names below are shown in Dutch; use the user's language (`T` in `cards.js`). Frames left to right, 260 px apart. Rules for frames, `run_id`, lineage: `gimc-canvas` and its `references/layout.md`.

## Layout (as `gimc-canvas` asks)

Frames get x/y; **cards get `frame_id` and `w`/`h`, never x/y**: FutureFlowAI puts them in a grid inside the frame, nothing
overlaps, and it fits the frame to its cards after each call. (Tested: two cards of 480×200 in a frame land at
(40, 56) and (40, 296).) Frame 1 goes at `next_free` from `gimc.canvas_board_overview` (a new board: 0, 0); every next
frame at `x = previous.x + previous.w + 260`, same `y`. Give each frame the width its cards need
(`w = 40 + columns × (card w + 40)`) so the fit does not move it into its neighbour. Check with
`gimc.canvas_board_overview`: `tidy.ok` must be true (no `overlaps`, `outside_frames`, `sticking_out`). A second
source on the same board goes below everything (`next_free`).

| Frame | Cards | Notes |
|---|---|---|
| **1 · Bron** (w 640) | Source card 240×480; note "Doel" 280×220 | `link` card with the source's first screen or thumbnail as poster, or `image`/`video` for a file |
| **2 · Basis** (w 1080) | `Regels en waarden`, `Palette`, `Fonts`, `Type scale`, each 480 wide; video: up to 2 proof stills (`image` cards, 480 wide), up to 3 on the whole board | `data.taste` on `Regels en waarden`; frame w ≥ card w + 80 |
| **3 · Signature** | one card, up to 640×430 (a phone-shaped source: 9:16, 270×480); video: one proof still beside it | frame w = 40 + card + 40 (+ still + 40 when a still sits beside it) |
| **4 · Elementen** | 5–10 cards, two columns of 320 or 480 | name by kind then content |
| **5 · Voorstellen** | one split card per part that matters, then one `Toepassing` | 540 wide each |

**Sizes.** A card is never wider than `frame.w − 80`. Take `h` from the content: measure the content height
locally (headless browser, `document.body.offsetHeight` with a short window) and use `fitH`; the render answer has no
height, so the contact sheet is where you see a strip or a cut-off line. Correct with
`gimc.canvas_update_item({ item_id, w, h })`, which needs no x/y (a `move` step does), then re-check `tidy.ok`. A card with
an empty strip at the bottom or a cut-off last line is a failed check. A navigation bar, a button row or a note gets
the height of what it holds, not a fixed 56 px.

## Proof stills (video)

Real stills prove a measured value (grade, light) better than any rebuild, never a font (that is `Fonts` and `Type scale`, in your own text). Rules: at most 3 per board, only on
`2 · Basis` and `3 · Signature`, as `image` cards (never the video, never on Elementen, Voorstellen or `Toepassing`).
Crop away logo, watermark, account name, readable text and any recognisable person; look at the cropped jpeg on disk
before uploading (the render does not check images); where it cannot be made clean there is no still. jpeg ≤ 1280 px, ≤ 500 KB. Title (user's language) like `Bewijs · <what it proves> · <s> s`; body: what it proves and that the
rebuild beside it is ours. Create the card in the plan (`create_item`, `kind: "image"`, `frame_id`, `w`, `h`), then
upload: `gimc.canvas_media_upload_url({ item_id, file_name, mime: "image/jpeg", bytes })` → PUT →
`gimc.canvas_media_complete({ item_id, path })`. Link `derived` from the Source card to the still and an `arrow` labelled "bewijs" to the card it proves.

## Plans

Three plans on one board; all `render: false`, because the render of many HTML cards can take longer than one
`gimc_execute` allows (30 s). The check is a separate call (below). This is a deliberate difference from the hub's
`render: true` for big plans, which fits when the plan is small enough to render in time.

1. **A, at once** (within a minute): `board: { folder_id, name }`, frame "1 · Bron", the Source card, the "Doel" note.
   Then upload the poster (`gimc.canvas_media_upload_url` with `role: "poster"`, PUT, `gimc.canvas_media_complete`).
2. **B** (`run_id` = the one in the answer of A, `append: true`): frames 2 and 3, Basis cards, Signature, the data
   (below), lineage and arrows. Refs from A (`src`, `f1`) still work.
3. **C** (`run_id` = the one in the answer of B, `append: true`): frames 4 and 5, elements, proposals, `Toepassing`,
   lineage and arrows. Heights are right from the start (`fitH`); a correction later is `gimc.canvas_update_item`.

**Chaining:** every answer has a **new** `run_id`: always chain the previous one. An old one answers "Dit deel is al
toegevoegd". Return `run_id` from every execute so you have it. Append only works within 15 minutes of the previous
part: later, send the next part with `board_id` instead and use ids for existing cards. A plan step has no `html`
field on `update_item`: a changed HTML card is a new card with `parent_id` (relation `variant`). An `update_item` step
takes no `run_id` (the plan refuses it); `skill` is accepted. A later part is `{ run_id, append: true, steps }`
at the top level and has **no** `board_id` or `board` (the plan refuses a following part that has one).
Give every step of a first plan the same `run_id` and `skill`. A plan that failed halfway cannot be continued
("Het vorige deel is niet afgerond"): send it again as a new plan with `board_id`, and make each frame big enough for
its cards first ("Het kader is vol"), or the frames of the failed attempt stay behind empty.

**The check:** `gimc.canvas_render_html_card({ board_id })` covers the cards of every plan part (a `run_id` covers
only that one part's cards, so do not use it). It renders 24 per call; the answer has `more_cards` when there are more:
call again with `item_ids` (`gimc.canvas_list_items`, kind `html`, groups of 24) until none is left. Every card `ok`,
no `overflow`, no `blocked`; judge height and empty strips on the contact sheet. Fix with `gimc.canvas_update_item`
(`w`, `h`) or one correction plan.

## HTML cards

`create_html_card` steps: `format: "page"`, `viewport_width` = the piece's real width, `w`/`h` the card on the board,
`use_brand: false` for the pieces in their taste, `use_brand: true` for the proposals and the `Toepassing` when the folder
has a brand.
Phone-shaped pieces: `format: "9:16"` (rendered at exactly 405×720: root div `405px × 720px`).

- **Size:** `h` ≈ the page's content height × (`w` ÷ `viewport_width`). No `min-height: 100vh` on `body`: the render
  uses a tall viewport and fills the card with blank. Put the ground on `html`.
- **No scripts needed, none used.** Motion in CSS with `@keyframes` and a `prefers-reduced-motion` rule. Drawing in
  CSS or SVG (an inline `<svg>` with a `feTurbulence` filter gives grain).
- Not allowed (removed): `button`, `input`, `label`, `form`, `iframe`, links to other pages. Controls are
  `<span role="button" tabindex="0">`. Images only `https:`/`data:image/…`: never their pictures.
- Fonts: a Google Fonts `<link>` of the open face (the swap). Their font files are never linked.
- A piece at another scale than the source scales every value; say so on the card (`Type scale`).
- **Language:** all text in a card is in the user's language; only hex, px, em, ms and font names are technical.
  `cards.js` has `LABELS` for Dutch and English: translate the object for another language.
- **Pictures are drawn:** a picture in a card is CSS or SVG in the light of the source (see SKILL.md §5), never a
  grey box.
- Values as captions belong on Palette, Fonts, Type scale and `Regels en waarden` only. Every other piece shows the
  thing itself, never "Opacity 0 → 1" in place of content.
- Each card: ≤ ±9 KB; each plan part ≤ ±40 KB.

## The data: `data.taste` on `Regels en waarden`

`data.taste` describes **the source only**. It is never the brand of the folder and never what "our" version must look like.

A `create_html_card` step has no `data` field: add an `update_item` step with `item` = the card's ref and
`data: { taste: … }` in the same plan. The card keeps its own `data.html`; `taste` is added next to it.

```json
{ "taste": {
  "v": 1,
  "source": { "kind": "site|image|post|carousel|video|ad|app", "url": "https://…", "title": "…" },
  "mode": "copy|restyle", "purpose": "what the user wants it for", "measured": "script|eye",
  "feels": "calm and technical; …",
  "rules": ["≤ 130 characters, with a number"], "swaps": ["Berkeley Mono → JetBrains Mono"], "avoid": ["…"],
  "values": { "--taste-ground": "#08090a", "--taste-ink": "#f7f8f8", "--taste-sans": "'Inter',sans-serif" },
  "colors": [{ "hex": "#08090a", "role": "ground", "share": 45, "where": "page" }],
  "fonts": [{ "family": "Inter Variable", "role": "sans", "gfont": "Inter", "weights": [{ "w": 510, "use": "headings" }] }],
  "scale": [{ "role": "h1", "family": "Inter Variable", "weight": 510, "size": 64, "line": 64, "tracking": -0.022, "sample": "your own line of new text, never the source's" }],
  "video": { "format": "9:16", "size": "720x1280", "fps": 30, "first_cut_s": 4.27, "cuts_s_first_30": [4.27, 5.77], "text_card_hold_s": 2 }
} }
```

`video` only for video and reels; analogous blocks for others (`carousel: { slides, ratio }`, `ad: { format }`) are
welcome. **Reading it:** `gimc.canvas_get_item({ item_id })` → `data.taste`. Find the item with
`gimc.canvas_list_items({ board_id, skill: "style-extractor" })`, then `gimc.canvas_get_item` on the html cards in the Basis
frame until one has `data.taste` (titles are in the user's language, so do not match on the title).

## Source card

- URL: `kind: "link"`, `source_url`, `platform: "other"`, `owner: "competitor"`; poster = `desktop-1.png` from
  `measure.mjs site`.
- Instagram post, carousel or reel, TikTok, YouTube: `kind: "link"`, `platform`, `account_handle`, `owner`; poster =
  the thumbnail or a still you cut (jpeg). Never the video itself.
- A file the user gave: `kind: "image"` or `"video"`, upload after the plan; a video also gets a poster.

## Lineage

`derived` from the Source card to `Regels en waarden`, from there to the Signature and the elements that came from a
rule. A `reel-analyzer` card of the same video on the board: a `derived` line from it to `Regels en waarden`.
Arrows (`arrow`, ≤ 4 words) only between neighbouring frames.

## The proposals

Split card (`Voorstel · <part>`): left "Dit doen zij" (a **real example** in their taste plus one line of what it
does), right "Zo zouden wij het doen" (our version for the user's goal, one line what changed, one line why). Both sides
show the **same sample text and structure**, so they compare line by line. For video the left side is a still-title or
a short CSS loop of the real moment (title card, subtitle, cut rhythm) with their type, colour and timing, never a
bare line of text on black. Their picture is drawn, not cut out of the video.

**Who decides "ours": the brand of the folder wins.** If `gimc.canvas_get_brand` gives a brand, the right side is
built from the brand (its `--brand-*` variables, `use_brand: true` on the step) and `data.taste` only gives direction
where the brand is silent (a rule about spacing, motion or density the brand does not set). Never override a brand
value with a taste value. No brand: build from the taste values and rules. 1-to-1 (the user asked for it): faithful
to the rules, on our content, and say on the card that the brand was set aside. New coat: keep the rules that carry
the taste, change surface and content, and name the twist. `Toepassing`: the brand rule is stated once, in SKILL.md §6 (one card, not split, with the brand when there is one).
