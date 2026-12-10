---
name: automations
description: Build, change, test and debug automations as a draft: a trigger, steps, own code, fixed blocks, approvals with a decision form, and "choose from a list". An admin puts it live. Use when the user says "automate", "every Monday", "when a lead comes in", "set up an automation", "workflow", "approval step", "why did this run fail", "weekly report".
---

# Automations

Call every tool as `gimc.<tool>(args)` inside `gimc_execute`; general rules (workspace `org_id`, approvals, errors) are in `gimc-platform`. Finding leads with Apify is in `leads-apify`. Without the `automations` part on the workspace the `automations_*` tools are not in the catalog: say so once and stop. Reading and validating is open to members; saving a draft, attaching a form and a test run need a workspace admin (as in the editor).

## What an automation is

One JSON document: `{ schema_version: 2, name, trigger: { type, config }, conditions: [], steps: [...], settings: { reentry, stop_on, send_window? } }`.

- **Trigger**: what starts a run. Per contact (a lead enters a stage, a message arrives, a webhook, a calendar event, manual) or for the whole company (`schedule`: interval, or weekly on days at a time).
- **Steps** run top to bottom, each with a unique short `id` (`s1`, `s2`, …):
  - `action`: a fixed block (send email, WhatsApp, LinkedIn, Instagram, webhook; add to list; move stage; set status; notify; agent draft; agent task), **Own code** (`code.run`) or **Action** (`capability.call`).
  - **Agent task** (`agent.task`, `{ agent_id, instruction, model? }`): an agent carries out the instruction and answers in one fixed chat of this automation, with a bell notification for the activator. Only with a schedule trigger and before `for_each` (no contact). Take `agent_id` from `references`.
  - `wait`, `condition` (stop when false), `stop_if` (stop when true), `branch` (yes/no paths, last in its list).
  - `for_each`: everything after it runs once per item: a call list (`{ type: "list", list_id }`) or **choose from a list** (`{ type: "choice", key, pick?, contact? }`).
- **Fields** from earlier steps go into texts as `{{trigger.x}}`, `{{stap.<id>.<field>}}`, from own code `{{stap.<id>.uitkomst.<key>}}`, per item `{{item.x}}`.

Always start with `automations_describe_elements` (`section: "overview"`), then fetch only the sections you need: `apps` (the building blocks per app, as the editor shows them: Logic, LinkedIn, WhatsApp, Email, Calendar, …, each with its triggers, actions and conditions and how to put them in the document; this is only a grouping, a document never stores an app), `document` (JSON schema), `triggers`, `actions`, `code_tools`, `action_capabilities`, `approval_forms`, `references` (lists, stages, senders, agents, calendars, webhooks with their ids) and `fields` (with `automation_id` and `step_id`). Never guess an id; take it from `references`.

## The blocks that matter

**Own code** (`code.run`): config `{ title, code, tools: [...], outputs?: [{ key, label }] }`. `code` is one function, `async (ctx) => { …; return { … } }`, never loose statements.
- The code calls only tools on its `tools` list: `await gimc.<tool>(args)`. `section: "code_tools"` lists what is allowed for the person who runs it.
- It reads `ctx.trigger`, `ctx.steps.<id>` (earlier steps, `uitkomst` for code and Action), `ctx.run` and `ctx.now`; it returns JSON. Each `outputs` key becomes a field for later steps.
- `await ctx.waitFor({ apify_run: id })` or `await ctx.waitFor({ minutes: n })` pauses the block (up to 24 hours) and replays it afterwards; calls before the wait are not repeated.
- **Own code never sends** and never does what only a human may do: those tools are refused. Sending is always a fixed block.
- Limits per round: 30 s, 60 calls, a result up to 24,000 characters.

**Action** (`capability.call`): config `{ capability, input, outputs? }`. One platform action, chosen from `section: "action_capabilities"`. Every capability says how it may be used in automations (its `automation` field): `read` and `write` can be an Action or a tool in code; `block_only` only as a fixed block; `never` not at all. While the automation is in test mode every `write` runs dry.

**Approval** (`approval` on an action, or on `for_each` with `source.type: "choice"`): a human decides in **Beslissingen** before the step runs.
- `{ form: { preset, root? } | { spec }, deciders?: "admins" | "members", expires_hours? }`.
- Presets on an action: `lead`, `message`, `content` (data at `root`, default `run.voorstel`: what the step is about to do). Presets for choose from a list: `candidate`, `pick` (choice key `kandidaat` / `items`; `root` is an earlier step, e.g. `stap.s1.uitkomst`).
- Own form: a spec `gimc.decision_form/1` built **only from the fixed blocks** (`section: "approval_forms"` lists them with the JSON schema and an example). Never HTML.
- Every outcome has a kind: `approve` (the run goes on), `reject` (the run stops), `revise` (the run stops, the requested change is recorded and the maker gets one notification).
- The form is set per step and fixed once the automation is published.

**Choose from a list**: `{ id, kind: "for_each", source: { type: "choice", key: "items", pick: { min: 1, max: 5 }, contact?: { name: "{{item.naam}}", email: "{{item.email}}" } }, approval: { form: { preset: "pick", root: "stap.s1.uitkomst" } } }`. A human picks items; each picked item gets its own run from the next step. With `contact` the item becomes a contact (it needs an email, phone or LinkedIn).

## Workflow

1. **Ask what it should do** in one round: when it starts, what it does, who decides, what goes out and through which mailbox or account.
2. **Read the building blocks** (`automations_describe_elements`), and existing automations with `automations_list` / `automations_get` so you do not build a duplicate.
3. **Save a draft**: `automations_save_draft` with the whole `definition` (no `automation_id` for a new one). Every later save of the same draft passes the returned `automation_id` and `draft_updated_at` (as `expected_draft_updated_at`); a conflict means someone else changed it, read it again with `automations_get`. An automation sits in a folder: pass `folder_id` (the folder the work belongs to; left out it goes to the top folder, `null` moves it back there) and `automations_list` takes `folder_id` to list one folder with everything below it. When you work as an agent or inside an automation, only folders in your own reach are allowed (see `gimc-canvas`, references/folders.md).
4. **Fix every issue**: the save returns `issues` (errors, with a path) and `warnings`; `automations_validate` uses exactly the rules of the editor and of publishing. Repeat until `valid` is true.
5. **Approval with an own form**: build the spec, check it with `automations_form_validate` (with `automation_id` and `step_id` it uses that step's sample values). **Show the `preview_text` to the user** and adjust until they like it; then `automations_set_approval`.
6. **Test**: `automations_test_run`. Own code really runs, but every write runs dry; fixed blocks never run (sending never happens); approvals show their form with test data and the test goes on with the first outcome that continues (or pass `approval_outcomes`). Nothing is stored as a run. The one exception: an Apify run started in own code really starts, within the company's limits. For a per-contact trigger pass `person_id` of a contact with the label Test, or leave it out for a made-up test contact. A `paused` step waits on Apify or minutes: test again later with the same `test_id`.
7. **Report** per step what happened, the result of own code, and every failed call with its error.
8. **Say plainly**: "The draft is ready. An admin puts it live under Automatiseringen (publish); new sending steps start in test mode." You never publish, switch on, pause or switch test mode off. `automations_publish` only works for a platform agent in a chat set to "AI keurt alles goed"; through this plugin it always refuses.

## Debugging a live automation

`automations_list_runs` (filter on `automation_id`, `status: "failed"`), then `automations_get_run`: every step with status and reason, and for own code each tool call with its error. Fix the draft, test it, and ask an admin to publish the new version. Runs of private contacts are never shown.

## Example A: find leads, approve, one fixed mail per lead

```json
{ "schema_version": 2, "name": "Weekly leads: bakeries", "conditions": [],
  "trigger": { "type": "schedule", "config": { "mode": "weekly", "days": [1], "time": "09:00", "timezone": "Europe/Amsterdam" } },
  "steps": [
    { "id": "s1", "kind": "action", "action": "code.run", "config": {
        "title": "Find leads", "tools": ["apify_start_run", "apify_read_dataset"],
        "outputs": [{ "key": "items", "label": "Leads" }],
        "code": "async (ctx) => {\n  const run = await gimc.apify_start_run({ actor_id: 'user~maps-scraper', input: { query: 'bakery Utrecht' }, max_items: 20, idempotency_key: ctx.run.id + '-' + ctx.run.step_id });\n  await ctx.waitFor({ apify_run: run.run_id });\n  const data = await gimc.apify_read_dataset({ run_id: run.run_id, limit: 25, fields: ['title', 'email', 'website'] });\n  return { items: data.items.filter((i) => i.email).map((i, n) => ({ id: String(n), titel: i.title, omschrijving: i.website, email: i.email })) };\n}" } },
    { "id": "s2", "kind": "for_each",
      "source": { "type": "choice", "key": "items", "pick": { "min": 1, "max": 10 }, "contact": { "name": "{{item.titel}}", "email": "{{item.email}}" } },
      "approval": { "form": { "preset": "pick", "root": "stap.s1.uitkomst" } } },
    { "id": "s3", "kind": "action", "action": "email.send", "config": {
        "sender_connection_id": "<id from references.email_senders>", "mode": "new",
        "subject": "Question for {{item.titel}}", "body_html": "<p>Hello,</p><p>…</p>" } }
  ],
  "settings": { "reentry": "always", "stop_on": ["replied", "unsubscribed"] } }
```

Check the actor's input and output first (`leads-apify`); the field names above are examples. The mail is a fixed block: it only goes out after an admin publishes, and in test mode only to contacts with the label Test.

## Example C: a recurring lead stream (what a feed used to be)

Feeds are replaced by automations. A fixed lead stream is: trigger `schedule` (`{ "mode": "interval", "every_minutes": 1440 }` or weekly) → own code **Leads zoeken** (tools `["apify_start_run"]`: start the tested actor with its `input`, `max_items` and an `idempotency_key` of `"automation-" + ctx.run.id + "-" + ctx.run.step_id`, then `await ctx.waitFor({ apify_run: run.run_id })`, return `{ apify_run_id, aantal }`) → own code **Leads klaarzetten** (tools `["apify_stage_run"]`: `gimc.apify_stage_run({ run_id, target_webhook_id })`; on a 409 wait 2 minutes with `ctx.waitFor({ minutes: 2 })` and retry, at most 3 times). The new leads then go straight to the webhook's automation: there is no hidden review and no setting on the connection. **Ask whether the user wants to see the leads first.** If so, put an approval on **Leads klaarzetten** (`automations_set_approval`, own form with the count from `stap.<search-step>.uitkomst.aantal` and the outcomes Doorzetten/Afwijzen): the run waits in Beslissingen before that block and only passes the leads on after a yes. Old feeds were converted into exactly this draft, with that approval (off, `apify_list_feeds` shows `migrated_to_automation_id`); an admin tests and publishes it.

## Example B: weekly marketing analysis, Monday 08:00

```json
{ "schema_version": 2, "name": "Weekly marketing analysis", "conditions": [],
  "trigger": { "type": "schedule", "config": { "mode": "weekly", "days": [1], "time": "08:00", "timezone": "Europe/Amsterdam" } },
  "steps": [
    { "id": "s1", "kind": "action", "action": "code.run", "config": {
        "title": "Collect figures", "tools": ["social_get_insights"],
        "outputs": [{ "key": "summary", "label": "Summary" }],
        "code": "async (ctx) => {\n  const week = await gimc.social_get_insights({ period_days: 7, sort: 'top', limit: 5 });\n  return { summary: JSON.stringify(week.totals ?? week).slice(0, 3000) };\n}" } },
    { "id": "s2", "kind": "action", "action": "notify.user", "config": {
        "to": "activator", "title": "Marketing week of {{trigger.gestart_om}}", "body": "{{stap.s1.uitkomst.summary}}" } }
  ],
  "settings": { "reentry": "always", "stop_on": [] } }
```

Take the exact tool arguments from `section: "code_tools"` and the tool's own description; add website figures the same way when a website tool is in that list. Instead of a notification the result can become a draft or a note through an **Action** that writes (it runs dry while testing). The schedule starts nothing until an admin publishes it.

## What you never do

- Publish, switch on, pause, archive or switch test mode off: an admin does that in the app and becomes the activator. The status (on, paused, archived, back to draft) is its own action, `automations.status.set`, for an admin in the app only; there is no tool for it.
- Send from own code, or send anything while testing.
- Replace a tool that the test refused (outside your rights) with fixed or made-up data: keep the tool and report the refusal; an admin's run has its own rights.
- Change contacts or appointments: read them, or propose a change.
- Use free HTML in a decision form, or invent ids, tools or fields that the building blocks do not list.
