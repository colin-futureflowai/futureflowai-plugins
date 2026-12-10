---
name: platform
description: How to work with the Sales First System platform through its MCP server: find tools with gimc_search, run them in code with gimc_execute, which areas exist (messaging, calendar, sequences, Ads, social, billing, skills), what you may and may not do, and how approvals work. Use when the user says "check Sales First System", "look in the inbox", "what's in my pipeline", "draft a reply in Sales First System", "look at my Ads numbers", "use the platform", or a task needs Sales First System data that no other skill covers.
---

# Sales First System platform

Sales First System is a high-ticket sales and marketing platform: conversations on WhatsApp, LinkedIn, Instagram and email, calendar, sequences, Google Ads data, social accounts and a content canvas. You reach all of it through two tools whose names end in `gimc_search` and `gimc_execute` (the prefix differs per app). None available: Sales First System is not connected. Say so once and do what you can without it.

Canvas work (boards, cards, posts to plan)? Follow `canvas`; this skill does not repeat it.

## How to call

1. **Find**: `gimc_search` runs a function over `ctx.catalog` (each entry: `name`, `namespace`, `description`, `readOnly`, `destructive`, `proposesOnly`, `declaration`). Example: `async (ctx) => ctx.catalog.filter(t => t.namespace === 'messaging').map(t => t.declaration)`. Ready-made code: `ctx.recipes`. It calls nothing.
2. **Run**: `gimc_execute` takes an async function; each tool is `await gimc.<tool_name>(args)`. **One step = one execute**: read and write in one script, `Promise.all` for independent reads, return only ids, counts and the few fields you need (the result is capped, so summarise in code, not in your head). Limits, recipes and examples: `canvas`, `references/code-mode.md`.
3. **Workspaces**: every answer carries `org_id`. Pass it on every next execute. `choose_workspace: true` with a list is a question, not a failure: use the workspace the user named, otherwise ask once.

Areas (the part of the tool name before the first `_`). The tools per area, with scope and what they may do, are in [references/namespaces.md](references/namespaces.md): `messaging`, `calendar`, `sequences`, `ads`, `social`, `canvas`, `billing`, `skills`, `agents`, plus `ext_<slug>__<tool>` for connectors the company added. Always check `gimc_search` for the exact signature; do not guess arguments. Work in Sales First System is organised in **folders**: one tree per workspace (top folder named after the company, Marketing and Sales below it, folders people add), and boards, documents, automations, leadflows and chats sit in folders. As an agent you work inside your own part of the tree; see `canvas`, references/folders.md.

## What you may not do

- **Nothing is sent.** There is no send tool. You write drafts (`gimc.messaging_draft_reply`) and internal notes; a human sends. Never try to reach real leads in another way, and never promise that something went out.
- **Sequences**: describe, validate, propose. Only a human activates or enrolls.
- **Public and costly steps** (publishing, approving, replying in public, boosting, going live) need a person's approval. You propose; they decide.
- **Human-only actions** are not in the catalog for you: publishing or activating automations (you may build and test a draft: see `automations`), changing contacts, linking accounts, changing agent settings, checkout. If the user asks, say a person does it in the app and name the screen.
- Don't post, reply or change anything on a linked account just to test. Read only, unless the user clearly asked.
- A person's scopes come from their role (messaging and social writing need an org admin); as an agent, yours come from your departments and level. A refusal names the missing scope or role: report it in one sentence.

## Approvals: Always, Ask, Never

Each tool has a setting per company: **Altijd toestaan** (Always) runs at once, **Vragen** (Ask) creates a proposal, **Nooit** (Never) is hidden and refused.

- Answer `{status: 'approval_pending', approval_id, message}` is not an error. Tell the user a proposal waits in **Beslissingen** (the decisions inbox), say what it is, and stop. Do not retry the same call, do not look for a way around it.
- Sending and publishing are always Never for agents, whatever the setting.
- Proposals expire after seven days.

## Errors

Errors are short Dutch sentences naming the cause. Fix what they name, once. A refusal is an exception with `message` and `status`: catch it with `try/catch` when you can go on, otherwise read it. 409 on a card or draft: read again, apply your change, retry once. Still failing: tell the user what was skipped and why; finish the rest of the work.

## Private data

Conversation content is the user's and their leads'. Summarise what the task needs; do not paste whole threads into the chat or into other tools. Private contacts and conversations are not returned to you; do not look for them.

## Skills

`gimc.skills_read` returns the full text of a skill the company has set up for its agents. For the plugin's own skills, use the Skill tool.
