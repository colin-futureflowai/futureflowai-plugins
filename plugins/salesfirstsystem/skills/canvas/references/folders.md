# Folders and folder notes

Folders are the main structure of a workspace. Each workspace has one tree: a top folder (the *hoofdmap*, named after the company; the one folder without a parent), with the departments Marketing and Sales directly under it and any folders people add below. A folder holds more than boards: documents, automations, leadflows and chats live in folders too, and people see all of it on the folder screen in Sales First System (`/mappen/<folder_id>`). The canvas tools below touch boards, notes and the brand of a folder. Folders themselves are core: they exist whether or not the canvas is switched on. There is no marketing-only area any more; `area` (`'marketing'` or `'sales'`) is deprecated, filters nothing and stays only so old plugins keep working: never pass it, pass a `folder_id` or `parent_id`.

Every folder has one markdown note: its memory, read by you at the start of work and updated at the end of a run, like a CLAUDE.md per directory. People can read and edit the note in Sales First System too.

## What you get from the tools

- `gimc.canvas_list_folders` (optional `parent_id`: only the subfolders of that folder, `null` only the top folder itself, the one without a parent; Marketing and Sales are `parent_id` = the top folder's `folder_id`): each folder has `folder_id`, `path` ("Acme › Marketing › Client X › Launch", separated by ` › `), `board_count`, `folder_count` and `note_version`.
- Boards carry `folder_id` and `folder_path`. Pass `folder_id` to `gimc.canvas_list_boards`, `gimc.canvas_create_board`, `gimc.canvas_update_board` (moves the board) and `gimc.canvas_seed_default_boards`.
- `gimc.canvas_create_folder`: `name` (1–60 characters), optional `parent_id`, `seed_defaults`. Always pass `parent_id`. Only for old callers does a missing `parent_id` mean "under Marketing"; `parent_id: null` puts the folder directly under the top folder.
- `gimc.canvas_update_folder` renames or moves a folder. Archiving a folder is for people only. Content of an archived folder stays where it is and counts as part of the first active folder above it; nothing is rewritten.

## Your reach

A person (also through OAuth) reaches every folder. As an agent or automation your reach is a part of the tree: the folder of your task, otherwise the start folder of the agent, otherwise the whole tree; an automation works in the folder it sits in. Without `folder_id` or `board_id`, `gimc.canvas_get_context` starts in your own folder. Something outside your reach is refused with a short Dutch sentence (or reads as not found): do not look for a way around it, name the folder you needed and ask the user. Contacts, conversations and the knowledge base belong to the workspace, not to a folder.

## Matching names

Match on the end of the `path` first, case-insensitive: "client x" matches "Acme › Marketing › Client X". Then look at the boards of that folder.

- "Op het bord Launch" and two folders have a board "Launch": ask once ("In Client X or in Client Y?") and remember the answer for the conversation.
- "In de map Client X, bord Launch": the folder narrows the board, so no question is needed.
- The user names nothing and the conversation has not used a folder yet: one folder in the workspace means that one; several means ask once, listing the `path` values.
- A name that nearly matches ("Clientx"): confirm in one short question rather than creating a second folder.

## Creating a folder

Create one only when the user names it ("maak een map voor Client Y") or the work clearly needs its own place (a new client or campaign that has no folder). Never create a folder for a single card or a one-off run: use the folder the user is working in (the department folder, e.g. Marketing, when there is none).

1. Check `gimc.canvas_list_folders` first; the folder may already exist under another parent.
2. Ask once "standaardborden of vanaf nul?" (in the user's language), unless the user already said. Standaardborden = `seed_defaults: true`.
3. The top folder, Marketing and Sales always exist; you never create, move or archive them.
4. A subfolder: pass `parent_id` (Marketing, Sales or another folder). A folder next to Marketing and Sales: `parent_id: null`, but only when the user asks for that.

A folder without boards (made "vanaf nul") stays that way on purpose: give it only the boards a run needs, with `gimc.canvas_create_board` and its `folder_id`. Seed the default boards there only when the user asks. Without asking, seed them only in a brand-new workspace that has no boards yet (it already has its top folder, Marketing and Sales).

## The folder note

Read it with `gimc.canvas_get_folder_note` (`with_parents: true` gives the parents' notes too, top-down). The answer has the text and the `version`; an empty text means there is no note yet. With `version` you read an older version.

Write it with `gimc.canvas_update_folder_note`: the **whole** text as `body`, plus the `expected_version` you read (`0` when there was no note). Old versions stay, so nothing is lost, but a stale `expected_version` is refused.

Keep it short, a screen or less. Headings that work:

```markdown
# Client X

## Where things are
- Board "In productie": reels for the launch, run ids reel-launch-*.
- Board "Onderzoek & concurrentie": competitor notes.

## Decisions
- Tone: direct, no jargon. Hook B won the first test.
- Reels are 9:16, 30–45 seconds, captions in Dutch.

## Open work
- Cover for reel 3 still missing.
- Waiting for the user's choice between two scripts.

## What the user wants
- Two reels a week, published on Tuesday and Friday.
```

Rules:

- **Add, don't replace.** Keep every line a person wrote and place new lines under the right heading. Remove only lines you wrote yourself that are now outdated (for example finished open work).
- **Short and useful for the next session**: where things are, decisions, open work, what the user wants. No conversation transcripts, no card bodies.
- **Nothing personal or sensitive**: no phone numbers, email addresses, passwords or private details of contacts or people.
- **Write once per run**, at the end, and only when there is something new.

## Conflicts

`gimc.canvas_update_folder_note` fails when the note changed since you read it (a person or another session saved a newer version). Never overwrite. Read the note again, merge your new lines into the newer text, and write once more with the new `version` as `expected_version`. If it fails a second time, skip the update and tell the user in one sentence that the note was not saved.
