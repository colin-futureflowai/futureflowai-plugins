---
name: going-viral
description: >
  Makes short-form video go viral in two modes: strategy (pick one goal, the emotion that drives it,
  then the hook and funnel around it) and review (why a reel flopped, checked against real winners
  and flops). Use when the user says "go viral", "why isn't my content getting views", "my reels
  flop", "why did this post flop", "viral strategy", "how do I get more reach / saves / shares /
  followers" or "how do I grow on Instagram / TikTok / Shorts". Hooks: viral-hook-writer.
user-invokable: true
argument-hint: "[your reel topic/idea + your goal: saves / shares / followers / leads, or a reel that flopped]"
license: MIT
metadata:
  author: Ootto
  version: "2.0.0"
  category: content
---

# Going Viral — the strategy and the review

Most "go viral" advice is tactics with no spine. This is the spine: **virality is engineered, not lucky.**
Pick ONE goal → manufacture the emotion that drives it → build the hook + funnel around it. The reel
manufactures the *feeling*; the caption/DM delivers the *value*.

> Distilled from 160+ analysed viral reels, the research consensus (Berger & Milkman: sharing is driven
> by high **arousal**, not positivity; ~68% of people share to signal *who they are*; saves = a promise to
> future-self; open loops must stay open past the 7–15s checkpoint) and the winners and flops of 262 posts
> and 3.5M views on @jayantcreates.ai ([references/winners-and-flops.md](references/winners-and-flops.md)).

| The user brings | Mode | Result |
|---|---|---|
| An idea, a topic or a growth question (default) | **1 · Strategy** | the goal, the emotion, the mechanic, the hook brief and the funnel |
| A reel or post that flopped | **2 · Review** | the one change that mattered most + a rewritten opening |

This skill decides **what** to make and **why**. The words come from the step skills:
**viral-hook-writer** writes the hooks, **reel-scripter** the script, **content-factory** runs the whole reel.

## Mode 1 — Strategy

### Step 1 — Pick ONE goal (it dictates everything)

| GOAL | Emotion to trigger | The mechanic | How to build it |
|---|---|---|---|
| **SAVE** | relief + fear-of-forgetting | a finite numbered system + "future-you will need this" | a list/steps that *assembles on one frame* → "save so you don't lose it"; put the depth in the caption |
| **SHARE** | awe / indignation / status | meta self-proving · "you're being ripped off" · "almost nobody knows" | open on the finished result then reveal how · "$5K agency → free" · scarcity + "send this to someone still doing it the hard way" |
| **FOLLOW** | FOMO ("don't fall behind") + aspiration | anti-falling-behind framing + result-first proof + a consistent brand | show the gap (manual you vs automated them), a real climbing number, a recognizable look every post |
| **LEAD** | greed + terminal curiosity | a named *free* deliverable withheld behind a keyword | show the value, withhold the thing → "comment WORD" → instant honest DM |

Pick the goal **before** scripting. Optimize for **identity signal**, not raw value — a share has to make
the *sender* look smart/early/right. High-arousal beats positive: awe, anger, FOMO over calm tips.

**Talk about their thing, not your tool.** Posts that named the viewer ("you", "your") in the first line
had a median of 5,186 views, against 3,930 without. The viewer is the main character; the tool is the vehicle.
"7 Claude tricks that feel illegal to know" got 335 views; "Editing a video? Just tell Claude" got 306,575.

### Step 2 — The hook brief (the first ~1.5s decide everything)

Decide the angle and what happens on screen; then let **viral-hook-writer** write the hooks (its
[frame-zero checklist](../viral-hook-writer/references/frame-zero.md) checks the opening).

- **Frame 0 IS the hook.** The biggest element is already on screen AND moving — a count-up number, a
  finished artifact, a UI caught mid-action. It owns ≥40% of the frame and is **legible on mute**
  (70–85% watch sound-off). No fade-from-black, no slow logo build, no title card.
- **Order: motion → lock → claim.** Let the moving element run ~1s, lock it, *then* spring the one-line
  claim. The claim lands **~1.2–1.6s** — never at 0s (no payoff yet), never at 3s+ (too late).
- **Show what the viewer knows.** Five of the seven biggest winners opened on two logos the viewer knows,
  joined by a line or a cable. Abstract tunnels, gradients and static cards all stayed under 1,000 views.
- **Open a gap, not a fact.** "The one setting that doubled my reach" — never "here are some reach tips."
  Curiosity or contrarian words had a median of 6,950 views, against 4,352 without.
- **Rotate the angle every post:** result first · self-proving ("Nobody filmed this video") · contrarian
  ("Stop paying an agency for Instagram") · pain first ("you're losing leads in your DMs every night") ·
  something breaks (the thing on screen literally breaks). The self-proving angle is the strongest **when
  it's true**. The "N things nobody uses" listicle fatigues fastest; don't default to it.

### Step 3 — Hold them (after the hook)

- **Show, don't tell — every line gets a visual.** Each sentence gets its own mechanism on screen: a screen
  that types, a counter that climbs, a phone that receives a message. Never a plain text card for a demo line.
- **Nothing static.** If two frames a second apart look the same, add motion. A frozen frame is where people scroll.
- **Real proof only:** real screens, real numbers, real results. A fake number gets caught and kills trust.
- **Stock footage:** pick the clip where something visibly happens (a person reacting, celebrating, shocked).
  Search for the action or emotion ("woman jumping with joy"), not the noun ("woman").
- **Keep it short + re-watchable.** The reel teases; the caption delivers. A tight loop drives replays,
  and replays drive reach.

### Step 3.5 — Curiosity & the incentivized wait (make them watch to the END)

The single biggest watch-time lever: **give them a reason to wait — promise the payoff up front, then
withhold it until the end.** This is exactly what made *"I let Claude post for 6 days — Day 6 broke
everything"* work: the climax is teased in second 0, but you have to watch the whole thing to get it.

Decide here, as strategy: **does this reel withhold its payoff** (the default for value and lead posts),
**what exactly is the reward** for reaching the end (the result, the prompt, the number — never a vague
"stay tuned"), and **where it lives** (last beat, or caption + DM). How the script then teases, numbers the
road, builds and pays off — and re-hooks at the dips — is the anticipation principle of **reel-scripter**
([storytelling](../reel-scripter/references/storytelling.md), §6); the curiosity-gap hook formulas are in
**viral-hook-writer** (category 01).

### Step 4 — Convert (the funnel)

The reel hooks + teases → the **caption** delivers the full value → a **comment keyword → DM** turns
a watcher into a lead.

- **CTA = one action.** Save ("don't lose this") / Share ("send to someone still doing it by hand") /
  Follow ("don't fall behind") / Comment a keyword ("comment WORD → I'll DM it").
- **Keyword in the first line of the caption** (most people never tap "more"). Posts with a comment keyword
  in the first line had a median of 5,684 views, against 4,311 without. Keyword CTAs convert ~5–15% vs
  ~1–3% for "link in bio."
- **The link goes in the DM, never the public comment** (links in comments get reach-suppressed; the DM
  keeps the lead in your inbox).
- The keyword → DM loop is a **reply campaign in Sales First System**: **social-engagement** sets it up as a concept and a
  person sets it live. Never promise a DM that nothing will send.

### Output

```
GOAL: save / share / follow / lead — and why
EMOTION + MECHANIC: ...
ANGLE: result first / self-proving / contrarian / pain first / something breaks
HOOK BRIEF: what is on screen at 0s, the claim at ~1.2s → hand to viral-hook-writer
THE WAIT: the promised payoff, the beats with a visible finish line
PAYOFF LIVES: in the reel / in the caption + DM
CTA: one action (+ keyword and what the DM delivers)
```

## Mode 2 — Review: why did this flop?

1. Look at frame 0, 0.5s, 1s, 2s and 3s only.
2. Compare against the flop patterns in [references/winners-and-flops.md](references/winners-and-flops.md):
   abstract background, static card, empty or black frame 0, small low-contrast text, about AI or "me"
   instead of the viewer's account.
3. Check the opening against the eight points in the
   [frame-zero checklist](../viral-hook-writer/references/frame-zero.md).
4. Check the rest: is it about their thing (Step 1), is every line shown (Step 3), is there one CTA with a
   real keyword (Step 4)?
5. Give **the one change that would have mattered most**, then a rewritten opening as a 0–3s timeline that
   passes all eight points. For more hook options, hand it to viral-hook-writer.

Real numbers only: if you don't have the reel's views or retention, ask for them or say you're judging the
frames alone.

## The non-negotiables (every post)
1. **Honesty** — any stat you show must be real/defensible; any "comment WORD → I'll DM it" must actually
   deliver. Tease, never lie — every loop you open must close, or reach + trust both collapse.
2. **Originality** — model a proven reel's *technique/structure*, write your OWN words + visuals. Never
   copy a creator's script/voice/caption — the platforms bury copies.
3. **Identity + arousal** — make it shareable because it signals who the sharer is, and because it fires
   a high-arousal emotion. Calm, neutral "value" doesn't spread.

## The 5-step checklist
1. Choose the goal → look up its emotion (Step 1).
2. Manufacture that emotion with the matching mechanic; obey the hook rule (Step 2).
3. Open a curiosity gap in the hook — **promise the payoff up front, withhold it to the end** (Step 3.5;
   reel-scripter writes it).
4. Decide where the payoff lives — in-reel (proof) or withheld to caption + DM (default for value/lead posts).
5. Convert with one CTA — Save / Share / Follow / Comment-keyword — and close every loop you opened.

## Works with
**agent-reach** (scrape Reddit demand + find the reel to model) · **reel-analyzer** (study a proven viral
reel first) · **viral-hook-writer** (the hooks) · **reel-scripter** + **reel-builder** (build it) ·
**caption-and-hashtags** (the caption funnel) · **social-engagement** (the keyword → DM reply campaign) ·
**content-factory** (runs the whole pipeline).

## Put it on Sales First System

When the work above is done, put the result on the Sales First System canvas. Follow the `gimc-canvas` skill for how.

- Create the card(s) with kind `doc` in frame "Strategie", with `skill: "going-viral"` and the `run_id` of this run.
- If this work came from a card on the board, draw a line with relation `derived` from that source card to the new card(s).
- Comment keyword → reply or DM runs in Sales First System, never in an outside tool (no ManyChat, no comment monitor, cron, GitHub Action or `auto_responses.json`): save the rule as a concept with `gimc.social_save_reply_campaign` (keywords, link-free public reply, DM). Before the post is published, pass `item_id` (the post card) and `platform`; Sales First System hangs it on the post once it is live and tells a person, who sets it live. On a published post pass `account_id` and `platform_post_id`.

  ```js
  async () => {
    const r = await gimc.social_save_reply_campaign({
      item_id: 'POST_CARD_ID', platform: 'instagram', name: 'NAME', keywords: ['KEYWORD'], match_mode: 'word',
      public_reply: 'PUBLIC_REPLY_WITHOUT_LINK', dm_message: 'DM_WITH_LINK', daily_max: 25,
    })
    return { campaign_id: r.campaign_id, status: r.status, waiting_for_post: r.waiting_for_post ?? false, app_url: r.app_url }
  }
  ```

- Example videos from other accounts are `link` cards with their thumbnail as poster, never uploaded copies; see `gimc-canvas` (media, "Social video from another account").
- Then close in the chat with 1–3 sentences: what is ready, on which board or card, the link (`app_url` from the answer) and what the user can do now. Don't repeat in the chat what is on the canvas (no card texts, no list of titles), unless the user asks for the text there.
- Facts in a card (numbers, prices, names, dates, claims) come only from the brand, the folder note, Sales First System data or a source you name; anything else is marked "aanname" on the card.
- In code mode this is one `gimc_execute` (fill in the CAPITALS; folder and board as `gimc-canvas` §3 says). The next step of the same run reuses `frame_id`, or makes the next frame in the same `gimc.canvas_create_items` call. Pass the returned `org_id` on every later `gimc_execute`. `board_not_found`: create that board only when the user asked for it or `gimc-canvas` §3 names it as the default, then run again. `inbox`: pick those up first (`gimc-canvas` §4).

```js
async () => {
  const c = await gimc.canvas_get_context({ workspace: 'WORKSPACE', folder: 'FOLDER' })
  if (c.choose_workspace || c.folder_not_found || c.folder_matches) return c
  const board = c.boards.find(b => b.name.toLowerCase() === 'BOARD'.toLowerCase())
  // A new board only when the user asked for one: gimc.canvas_create_board({ folder_id: c.folder.id, name }).
  if (!board) return { board_not_found: 'BOARD', boards: c.boards.map(b => b.name) }
  const inbox = await gimc.canvas_inbox({ board_id: board.id })
  if (inbox.tasks.length || inbox.notes.length) return { board_id: board.id, inbox: {
    tasks: inbox.tasks.map(t => ({ task_id: t.id, item_id: t.item_id, instruction: t.instruction })),
    notes: inbox.notes.map(n => ({ comment_id: n.comment_id, item_id: n.item_id, body: n.body.slice(0, 200) })),
  } } // pick these up first (gimc-canvas §4), then run this again
  const { next_free } = await gimc.canvas_board_overview({ board_id: board.id })
  const run_id = 'RUN_ID', skill = 'going-viral'
  const r = await gimc.canvas_create_items({ board_id: board.id, items: [
    { ref: 'f', kind: 'frame', title: 'Strategie', x: next_free.x, y: next_free.y, run_id, skill },
    { ref: 'c1', kind: 'doc', frame_id: 'f', title: 'CARD_TITLE', body: 'CARD_BODY', run_id, skill },
  ] })
  return { org_id: c.workspace?.org_id, board_id: board.id, frame_id: r.items.find(i => i.ref === 'f').id, item_ids: r.items.filter(i => i.ref !== 'f').map(i => i.id), app_url: r.app_url }
}
```

- If the canvas fails (no connection, no rights, a refused upload such as `CONNECT tunnel failed, response 403`), finish the work anyway, give the result in the chat and say in one sentence that the canvas was skipped and why, in plain words without status codes or tool names (for example: "Inplannen lukte niet: er is nog geen Instagram-account gekoppeld (Socials → Accounts)."). For a refused upload, point to `gimc-canvas`. The canvas never blocks this skill.
