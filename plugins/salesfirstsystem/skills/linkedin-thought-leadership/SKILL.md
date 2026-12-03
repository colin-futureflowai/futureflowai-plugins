---
name: linkedin-thought-leadership
description: >
  Use when a founder, operator, or subject-matter expert needs a credible LinkedIn point of view based
  on work they can genuinely explain. Also when the user says "turn this lesson into a LinkedIn post",
  "what should I say on LinkedIn?", "build a founder point of view", "make this insight useful for
  buyers", or "plan a LinkedIn series".
---

# LinkedIn Thought Leadership

Turn real operating experience into a clear, useful perspective that earns attention without pretending expertise the author does not have.

## 1. Establish the author's right to say it

Ask what the author directly observed, built, tested, changed, or learned; who the post is for; and what evidence can be shown. Separate firsthand experience from a secondhand opinion. If the author cannot stand behind the claim, frame it as a question or choose a different source.

## 2. Find one teachable tension

Choose one costly misconception, surprising trade-off, operating decision, or lesson from the evidence. Explain why a reader in a similar situation should care now. The point is not to sound definitive; it is to give a useful way to make a decision.

## 3. Build the post around proof

Use a concrete situation, the decision made, the reasoning, the outcome or uncertainty, and the takeaway. Keep the opening specific enough to filter for the right reader. Add an example, process, or limitation when it makes the lesson more credible.

## 4. Design the conversation and follow-through

End with a question only if the author can meaningfully engage with answers. Otherwise use a modest action: save the framework, compare notes, or see the approved resource. Suggest comments the author can add from real context, and specify how to learn from responses rather than chasing impressions alone.

## Hard rules

- Do not invent founder stories, customer outcomes, job titles, or operating facts.
- Avoid borrowed certainty: name limits, context, and trade-offs when they matter.
- Never use engagement bait that asks for comments without a useful conversation.
- Keep promotional claims secondary to the lesson and within approved proof.
- Write in the author's actual level of authority, not a universal voice.

## Failure modes

| Failure | Do this instead |
| --- | --- |
| The post is an abstract maxim | Lead with a real decision or observed tension. |
| The insight becomes a disguised product pitch | Teach the lesson first and use only an approved, relevant next step. |
| The author cannot defend every sentence | Remove the claim or qualify it with the real evidence. |
| Comments become a vanity loop | Ask a specific question and capture recurring answers for social-listening. |

## Where it sits

Use social-listening and positioning-audit to find credible themes. Use social-proof-mining when a proof point requires approval. Use campaign-brief for launch communications and cross-platform-distribution when the LinkedIn post has a role in a broader plan.

## Put it on Sales First System

When the work above is done, put the result on the Sales First System canvas. Follow the `gimc-canvas` skill for how.

- Create the card(s) with kind `note` in frame "Publicatie", with `skill: "linkedin-thought-leadership"` and the `run_id` of this run.
- If this work came from a card on the board, draw a line with relation `derived` from that source card to the new card(s).
- When the user wants the post ready to schedule: one `gimc.canvas_create_build` call (type `post`, platform `linkedin`, the post text as `caption`, optionally one image slide) as described in the `canvas-builds` skill, instead of a note card.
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
  const run_id = 'RUN_ID', skill = 'linkedin-thought-leadership'
  const r = await gimc.canvas_create_items({ board_id: board.id, items: [
    { ref: 'f', kind: 'frame', title: 'Publicatie', x: next_free.x, y: next_free.y, run_id, skill },
    { ref: 'c1', kind: 'note', frame_id: 'f', title: 'CARD_TITLE', body: 'CARD_BODY', run_id, skill },
  ] })
  return { org_id: c.workspace?.org_id, board_id: board.id, frame_id: r.items.find(i => i.ref === 'f').id, item_ids: r.items.filter(i => i.ref !== 'f').map(i => i.id), app_url: r.app_url }
}
```

- If the canvas fails (no connection, no rights, a refused upload such as `CONNECT tunnel failed, response 403`), finish the work anyway, give the result in the chat and say in one sentence that the canvas was skipped and why, in plain words without status codes or tool names (for example: "Inplannen lukte niet: er is nog geen Instagram-account gekoppeld (Socials → Accounts)."). For a refused upload, point to `gimc-canvas`. The canvas never blocks this skill.
