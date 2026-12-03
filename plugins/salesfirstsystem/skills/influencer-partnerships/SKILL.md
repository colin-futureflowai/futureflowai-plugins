---
name: influencer-partnerships
description: >
  Use when you need to decide whether a creator partnership is appropriate and prepare a truthful,
  mutually useful collaboration brief. Also when the user says "should we work with this creator?",
  "evaluate these influencers", "make a creator partnership brief", "how do we structure this
  collaboration?", or "what should a partner post?".
---

# Influencer Partnerships

Evaluate and structure creator collaborations around real audience fit, transparent terms, and claims both sides can defend.

## 1. Define the partnership job

Start with the campaign objective, audience situation, approved offer, proof, budget or compensation constraints, timing, and the role a creator could credibly play. A creator is not automatically a distribution channel; state what their audience gains from the collaboration.

## 2. Assess fit from supplied evidence

Review only evidence provided or publicly verified by the operator: recent work, audience conversation quality, topic relevance, format strength, brand conflicts, and disclosure norms. Separate observable fit from assumptions. If audience data is unavailable, record that as an uncertainty rather than inventing a reach forecast.

## 3. Build a creator-respecting brief

Share the non-negotiable facts, claim boundaries, required disclosures, deliverables, timing, rights, review process, compensation terms, and a clear creative latitude zone. Explain the audience problem to solve, not a script to recite. Identify what the creator must not imply.

## 4. Agree on measurement and learning

Define what success means, the approved tracking method, the reporting window, and who owns follow-up. Review work against the agreed brief, not taste alone. Capture learning about fit, message, and format for future partnerships without ranking creators by a single vanity metric.

## Hard rules

- Never conceal paid, gifted, affiliate, or other material relationships; follow applicable disclosure requirements.
- Do not claim audience demographics, reach, or conversion without supplied evidence.
- Do not require a creator to make unsupported product or performance claims.
- Respect creator terms, usage rights, exclusivity, and consent before reusing material.
- Never pressure creators or their audiences into unsolicited contact or deceptive engagement.

## Failure modes

| Failure | Do this instead |
| --- | --- |
| Selection is based only on follower count | Evaluate topical fit, audience conversation, format, and evidence quality. |
| The brief removes the creator's voice | State truth boundaries and desired outcome, then leave creative room. |
| A partnership is treated as a guaranteed sales channel | Define a test and learning goal, not an invented return. |
| Disclosure is an afterthought | Put required disclosure and approval expectations in the brief from the start. |

## Where it sits

Use campaign-brief before this skill. Use creator-outreach to contact a selected creator with a relevant, personalised note. Use social-proof-mining for approved proof and utm-campaign-plan for attributable links. Use launch-retrospective to decide what to repeat.

## Put it on Sales First System

When the work above is done, put the result on the Sales First System canvas. Follow the `gimc-canvas` skill for how.

- Create the card(s) with kind `doc` in frame "Planning", with `skill: "influencer-partnerships"` and the `run_id` of this run.
- If this work came from a card on the board, draw a line with relation `derived` from that source card to the new card(s).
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
  const run_id = 'RUN_ID', skill = 'influencer-partnerships'
  const r = await gimc.canvas_create_items({ board_id: board.id, items: [
    { ref: 'f', kind: 'frame', title: 'Planning', x: next_free.x, y: next_free.y, run_id, skill },
    { ref: 'c1', kind: 'doc', frame_id: 'f', title: 'CARD_TITLE', body: 'CARD_BODY', run_id, skill },
  ] })
  return { org_id: c.workspace?.org_id, board_id: board.id, frame_id: r.items.find(i => i.ref === 'f').id, item_ids: r.items.filter(i => i.ref !== 'f').map(i => i.id), app_url: r.app_url }
}
```

- If the canvas fails (no connection, no rights, a refused upload such as `CONNECT tunnel failed, response 403`), finish the work anyway, give the result in the chat and say in one sentence that the canvas was skipped and why, in plain words without status codes or tool names (for example: "Inplannen lukte niet: er is nog geen Instagram-account gekoppeld (Socials → Accounts)."). For a refused upload, point to `gimc-canvas`. The canvas never blocks this skill.
