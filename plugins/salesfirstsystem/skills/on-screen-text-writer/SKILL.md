---
name: on-screen-text-writer
description: >
  Writes the tight caption-style overlays that keep silent viewers watching to the end. Use when the
  user says "write the on-screen text", "captions for this reel", "text overlays", "what should appear
  on screen".
user-invokable: true
argument-hint: "[your script]"
license: MIT
metadata:
  author: Ootto
  version: "1.0.0"
  category: content
---

# On-Screen Text Writer — for the 80% watching on mute

Writes the tight caption-style overlays that keep silent viewers watching to the end.


## When to use
Most people watch on mute. The text has to carry the reel alone.

## What you'll need
Your script, with the beats marked if you have them.

## Instructions
Give Claude the input and run this.

```
You are my on-screen text writer. Script: [paste].

1. ONE LINE PER BEAT: the headline of that beat, not a transcript. Short enough to read before the cut.
2. EMPHASIS: mark the single word in each line to punch (bold/colour), so the edit knows.
3. TIMING: tie each line to the spoken word it should appear on.
4. MUTE PASS: list the lines in order on their own. Read them back — if the reel doesn't make sense from
   text alone, rewrite the ones that fail and tell me which.
5. LENGTH CHECK: flag any line over ~7 words.
```

**Honesty:** This is not your script written out. On-screen text is the headline of each beat — if it
duplicates the voiceover word for word, it's doing no work.

**Next:** [reel-builder](../reel-builder/SKILL.md)

## Put it on Sales First System

When the work above is done, put the result on the Sales First System canvas. Follow the `gimc-canvas` skill for how.

- Create the card(s) with kind `note` in frame "Tekst in beeld", with `skill: "on-screen-text-writer"` and the `run_id` of this run.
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
  const run_id = 'RUN_ID', skill = 'on-screen-text-writer'
  const r = await gimc.canvas_create_items({ board_id: board.id, items: [
    { ref: 'f', kind: 'frame', title: 'Tekst in beeld', x: next_free.x, y: next_free.y, run_id, skill },
    { ref: 'c1', kind: 'note', frame_id: 'f', title: 'CARD_TITLE', body: 'CARD_BODY', run_id, skill },
  ] })
  return { org_id: c.workspace?.org_id, board_id: board.id, frame_id: r.items.find(i => i.ref === 'f').id, item_ids: r.items.filter(i => i.ref !== 'f').map(i => i.id), app_url: r.app_url }
}
```

- If the canvas fails (no connection, no rights, a refused upload such as `CONNECT tunnel failed, response 403`), finish the work anyway, give the result in the chat and say in one sentence that the canvas was skipped and why, in plain words without status codes or tool names (for example: "Inplannen lukte niet: er is nog geen Instagram-account gekoppeld (Socials → Accounts)."). For a refused upload, point to `gimc-canvas`. The canvas never blocks this skill.
