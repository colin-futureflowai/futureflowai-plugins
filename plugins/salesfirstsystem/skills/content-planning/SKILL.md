---
name: content-planning
description: >
  Puts posts into the Sales First System content calendar and follows them to the platform: schedules canvas cards
  on dates and platforms, moves or cancels them, and reads what is planned and what went live. Use
  when the user says "plan these posts", "schedule this", "zet het in de contentkalender",
  "inplannen", "plan in voor donderdag", "klaar zetten", "verzet de post", "wat staat er gepland", or
  when content-calendar, best-time-scheduler or series-planner produced dated posts.
user-invokable: true
argument-hint: "[which cards or board, and when]"
---

# Content planning in Sales First System

You put dated posts into the Sales First System content calendar and follow them to the platform. The user sees them at
`/marketing/kalender` (month, week, filter per platform, drag to move) and as a layer in their agenda. Follow
`gimc-canvas` for the board itself; the short calendar rules are in its reference `references/scheduling.md`.

> **Sales First System tools run in code:** each `gimc.<tool>(…)` below is a call inside `gimc_execute` (find signatures with
> `gimc_search`); do a step in one execute and return only what you need. Examples: `gimc-canvas`, references/code-mode.md.

**Be honest about posting.** A post goes to the platform only when the company connected an account for every chosen
platform **and** the company's rule lets it through (see 2). Then the answer has `at_platform: true` and an empty
`publish_note`, and the platform posts it at the chosen time. Otherwise it stays in the calendar and `publish_note` says
why. Tell the user once, in one sentence. Say a post "will go live" only when `at_platform` is true; never say "is
published" before it is.

## 1. Find the cards

- The user names a board ("het bord TEST-Lancering"): `gimc.canvas_get_context`, then `gimc.canvas_list_boards` and
  `gimc.canvas_list_items` on that board. Pick the cards the user means (for "de 3 posts": the post-like cards — social
  posts, reels, carousels, images — not frames, notes or analyses), in board order (top to bottom, left to right).
- The posts do not exist yet: make them first as cards (follow `gimc-canvas`; a social post card has
  `data.platform` and `data.caption`), then schedule those cards.
- **Only posts can be scheduled.** Videos, images, carousels, post builds and cards with `data.platform` count as posts;
  an HTML card counts when it has a post format (`1:1`, `4:5`, `9:16`). Notes, scripts, analyses, reports and other
  cards are refused (409). A card that is meant as a post but is not one of those (a text card, an HTML page): mark it
  with `data.post = true` (`gimc.canvas_update_item` with the whole `data` plus `post: true`). A card that looks like a
  post but is not one: `data.post = false`. Never mark a report or an analysis as a post.

**The caption lives on the card.** The text under the post is `data.caption` of the card, separate from the card text
(`body`: script, notes, idea). Before you ask for approval, write it: `gimc.canvas_get_item`, then `gimc.canvas_update_item` with
the whole `data` plus `caption` (`data` replaces the object) and `expected_updated_at`. Never use the script or card
text as caption. The approval covers the caption; changing it later makes the approval stale.

In one execute (recipe `edit-safe`; for the caption, `change` becomes `item => ({ data: { ...item.data, caption: 'CAPTION' } })`):

```js
async () => {
  const change = item => ({ body: (item.body ?? '') + '\nNEW_LINE' })
  for (let attempt = 0; attempt < 2; attempt++) {
    const item = await gimc.canvas_get_item({ item_id: 'ITEM_ID' })
    try {
      const u = await gimc.canvas_update_item({ item_id: item.id, expected_updated_at: item.updated_at, ...change(item) })
      return { item_id: u.id, updated_at: u.updated_at }
    } catch (e) {
      if (e.status !== 409) throw e
    }
  }
  return { conflict: 'ITEM_ID' }
}
```

- Never schedule a card from another workspace or a card you cannot find; ask instead.

## 2. Approval: who may put a post at the platform

Each company has one rule, `publish_policy` (in the answer of `gimc.social_list_accounts`, set by an admin under Socials →
Publiceren):

| `publish_policy` | Who puts a post at the platform |
|---|---|
| `approved` (default) | a person, or you for a card a person approved |
| `human` | only a person; your posts wait in the calendar |
| `approval_required` | anyone, but only for an approved card |

A card's approval is in `review` on `gimc.canvas_get_item` and `gimc.canvas_list_items` (`status` `approved`, `requested` or
`changes_requested`; `stale: true` means the card changed after the decision and needs a new approval). You can ask
for approval, never give it.

- The cards are not approved (or stale) and the rule is `approved` or `approval_required`: call
  `gimc.canvas_request_review` with their `item_ids` and a one-line `comment` (what, where, when), then schedule them
  anyway. They wait in the calendar; tell the user that Sales First System puts them at the platform itself the moment someone
  approves the card. That step is not yours: never wait, poll or set a timer for the approval.
- Under `human` you schedule and a person takes it from there; no need to ask for approval unless the user wants it.
- **"Klaar om in te plannen" means: ask for approval.** When a card is ready (the user says "zet klaar", or you
  finished it), call `gimc.canvas_request_review` for every ready card that is not approved, in one call, instead of only
  saying or writing "klaar". The approve button on the card is the status: no separate "Klaar"-card or status note.
  Never put a card at the platform without approval under `approved` or `approval_required`.

**Renumbering.** When you renumber or reorder posts (#3 becomes #2), update every reference in one pass: frame titles,
card titles, evaluation and analysis cards that name the number, arrow labels and the folder note. Change the texts
first and move cards or frames last: a move gives a card a new version, so an update with the version you read before
it fails with 409. Then `gimc.canvas_list_items` on the board and check that no old number is left.

**Comment keyword → DM.** A post with a "comment WORD" CTA gets its reply campaign in Sales First System before it is published:
`gimc.social_save_reply_campaign` with `item_id` (the card) and `platform`. Sales First System hangs it on the post once it is live and
tells a person, who sets it live. Never an outside tool for this.

## 3. Pick the times

- Amsterdam time, written without offset: `2026-11-12T10:00`. Only future times.
- A whole week made and scheduled from one sentence ("maak de content voor volgende week") is the `week-planner`
  skill; it uses this skill for scheduling, music, post settings and approval.
- "Volgende week" = Monday to Sunday of the coming week. Spread posts over different days unless the user says
  otherwise; default posting time 10:00, or the times `best-time-scheduler` gave.
- Check what is already planned first: `gimc.canvas_list_schedule` with `from`/`to` for that week, and avoid two posts on
  the same platform at the same hour. Titles are not unique (other boards can hold a card with the same title): a
  planning belongs to this card only when its `item_id` is the card's id. Sales First System itself refuses a second planning of the
  same card, so never cancel a planning to remove a "duplicate"; cancel only when the user asks.

## 4. Schedule

One `gimc.canvas_schedule_posts` call for all posts of the run (max 50, all or nothing):

```js
async () => {
  const planned = await gimc.canvas_schedule_posts({ skill: 'content-planning', run_id: 'RUN_ID', posts: [
    { item_id: 'ITEM_1', scheduled_at: '2026-11-10T10:00', platforms: ['instagram'] },
    { item_id: 'ITEM_2', scheduled_at: '2026-11-12T10:00' },
  ] })
  return { schedule: planned.schedule.map(p => ({ id: p.id, at_platform: p.at_platform, note: p.publish_note })), app_url: planned.app_url }
}
```

- `platforms` may be left out when the card has a platform; otherwise give it (`instagram`, `linkedin`, `facebook`,
  `tiktok`, `x`, `youtube`).
- Card titles name the subject, with an optional number: `#2 · Walmart laat AI inkopen`. Never a day, date or time in
  a card title (not `#2 · ma 9 nov 19:00 · …`): Sales First System shows the moment next to the title everywhere, and a date in the
  title is wrong as soon as the post moves. Rename such cards before scheduling them.
- No `caption`: Sales First System takes `data.caption` of each card, exactly what was approved. A card without it goes without
  text, so write it on the card first. Another caption: change the card and ask for approval again.
- An error names the post (`posts.1: …`) and the cause. A card that is already scheduled: use
  `gimc.canvas_reschedule_post` with the `schedule_id` from the error instead.

## 4b. Instagram settings (and Facebook)

Choose the post settings with the user before scheduling, and pass them as `options` per post in
`gimc.canvas_schedule_posts` (or later on the planning: `gimc.canvas_reschedule_post` with only `schedule_id`, `options` and the
`updated_at` from `gimc.canvas_list_schedule` as `expected_updated_at`). Sales First System checks every field and says per field why
something does not fit; `options` replaces the whole object, so send all settings you want to keep.

```json
{ "instagram": { "trial": { "strategy": "SS_PERFORMANCE" }, "cover": { "kind": "frame", "offsetMs": 1500 },
                 "firstComment": "…", "collaborators": ["partner.account"] },
  "facebook":  { "contentType": "reel", "title": "…" } }
```

- **Trial reel** (`trial`, Reels only): for experimental content (new format, new hook, a test), so non-followers see it
  first. `MANUAL` = the user decides in the Instagram app; `SS_PERFORMANCE` = Instagram passes it on to followers when it
  does well. Not for the main post of a launch.
- **Cover** (`cover`, Reels only): `{ "kind": "frame", "offsetMs": … }` at the strongest frame. An own image is only the
  card's poster (`{ "kind": "image", "mediaPath": <poster_path> }`).
- **First comment** (`firstComment`, not for Stories): hashtags or the link explanation; keep the caption clean. It is
  own text outside the card's approval, so a person puts such a post at the platform.
- **Collaborators** (`collaborators`, up to 3 usernames, not for Stories): only accounts the user named.
- Other fields: `contentType` (`reel`, `feed`, `story`, `carousel`; default follows the media), `shareToFeed`,
  `userTags`, `locationId`, `commentsEnabled`, `isAiGenerated`, `isPaidPartnership`, `audioName`, `muteAudio`,
  `altText`. Facebook: `contentType` (`feed`, `reel`, `story`; a feed post without media is a text post, a link in the
  caption gets Facebook's preview), `title` (Reel), `firstComment`, `draft` (lands in Facebook's Publishing Tools, not
  live; the user publishes it there), `geoCountries` (ISO codes, up to 25), `isAiGenerated` (Reel or video Story only),
  `altText`, `collaborators` (numeric Facebook Page IDs, up to 10, Reel only, not with `draft`; only Pages the user
  named), `cover` (`{ "kind": "image", "mediaPath": <poster_path> }`, one video only). A Facebook Story has no caption.
- No settings needed: leave `options` out. Never invent settings the user did not want.

## 4c. Recommend music (Reels)

1. Find tracks with `gimc.social_search_audio`: trending without `q`, or by mood, genre or artist with `q`. An error that the
   account must be connected via Facebook: tell the user in one sentence (Socials → Accounts) and skip music.
2. Recommend 2–3 tracks with one reason each (fits the mood, trending now, length fits the reel). Never store or paste
   `preview_url`: it expires; the user can listen in Sales First System.
3. Put the choice on the post as `options.instagram.audio`: `{ "audioId": "…", "title": "…", "artist": "…",
   "audioVolume": 80, "videoVolume": 30 }` (lower `videoVolume` when the reel has its own voice-over, raise it otherwise).
   Not scheduled yet: put it in `options` of `gimc.canvas_schedule_posts`; scheduled: `gimc.canvas_reschedule_post` with
   `options` (all settings, they replace the old ones).
4. A person confirms the scheduling. Music works only on a Reel, and a track can disappear from the catalogue before
   the post goes out: Sales First System then holds the post and says why.

## 5. Approved later: Sales First System puts it at the platform

Approving a card puts its waiting plannings at the platform within seconds; Sales First System does that itself, so there is nothing
to do and nothing to wait for. Only when the inbox (`gimc.canvas_inbox`, or `include_inbox` in the context call) lists a
card under `reviews` as approved, or the user says a card is approved, and its planning is still not at the platform
(`publication.schedule.at_platform` is false on `gimc.canvas_get_item`), read its `publish_note`: it says why and who
acts (too late: a person picks a new time or places it now; a person must place it; the caption differs: change the
card and ask for approval again). Tell the user that in one sentence; a retry does not change it. Only when no note
explains it: try once more with `gimc.canvas_reschedule_post` with only its `schedule_id`, check `at_platform` in the
answer and tell the user. "Changes requested" is work and an open task in
the inbox (instruction "Wijziging gevraagd: …"): `gimc.canvas_claim_task` (taken by someone else: skip it), change the card
as asked, `gimc.canvas_complete_task`, then `gimc.canvas_request_review` again. Approving cancels open change tasks. Asking a
change (or withdrawing approval) takes a post that was already at the platform back to waiting; the next approval
sends the new version. If the planning still shows `at_platform: true` with `publish_note` "Staat al bij het
platform…", Sales First System could not take it back: tell the user to cancel or move it first, or the old post goes live.

## 6. Move, cancel, follow

- Move: `gimc.canvas_reschedule_post` with `schedule_id` and the new `scheduled_at` (the old time stays in the history).
  Text or platforms of a post that is already at the platform only a person changes.
- Changed `data.caption` of a scheduled card: give the planning the same text (`gimc.canvas_reschedule_post` with
  `caption`) and ask for approval again.
- Cancel: `gimc.canvas_cancel_scheduled_post`. Nothing is deleted; the card can be scheduled again later.
- Find a `schedule_id` with `gimc.canvas_list_schedule` (by `board_id`, `item_ids` or a date window).
- Where a card stands after scheduling: `publication` on `gimc.canvas_get_item` (status, at the platform, links per
  platform, boosts, reply campaigns). Numbers after posting: the `social-insights` skill.

## 7. Report

Call `gimc.canvas_list_schedule` for the window you planned and tell the user in a short list: day, time, platform, card
title, and per post whether it is at the platform or waiting (and for what: approval, a person, a connection). Add that
they can see and drag everything in the content calendar.

If a Sales First System tool fails, say what failed in one sentence and still give the user the plan as a list.
