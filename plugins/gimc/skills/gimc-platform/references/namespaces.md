# Namespaces and tools

Call as `gimc.<tool>(args)` inside `gimc_execute`. Exact arguments: `gimc_search` (`declaration`). Scope = what the token must have. A person via OAuth: every member gets the read scopes plus `canvas:write`; an org admin also gets messaging and social writing, sequence proposals and `billing:read`. As an agent, your scopes come from your departments and level (plus `skills:read`, and `agents:spawn` when allowed).

| Area | Tools | Scope | Notes |
|---|---|---|---|
| `messaging` | `gimc.messaging_activity_summary` (counts of agent tasks, active conversations and leads per stage over `period_days`, for your own or assigned call lists; not the canvas tasks), `gimc.messaging_list_conversations`, `gimc.messaging_get_conversation`, `gimc.messaging_search_messages`, `gimc.messaging_draft_reply`, `gimc.messaging_add_note`, `gimc.messaging_set_status` | `messaging:read`; the last three `messaging:write` (org admin) | Drafts and internal notes only; a human sends. |
| `calendar` | `gimc.calendar_list_appointments` | `calendar:read` | Read the appointments of a lead; no create or change. |
| `sequences` | `gimc.sequences_describe`, `gimc.sequences_list`, `gimc.sequences_get`, `gimc.sequences_validate`, `gimc.sequences_propose` | `sequences:read`; propose needs `sequences:propose` (org admin) | Describe first, validate, then propose. A human activates. |
| `ads` | `gimc.ads_describe_fields`, `gimc.ads_gaql`, `gimc.ads_gaql_parallel`, `gimc.ads_get_campaigns`, `gimc.ads_get_ad_groups`, `gimc.ads_get_ads`, `gimc.ads_get_keywords`, `gimc.ads_get_search_terms`, `gimc.ads_get_conversion_actions`, `gimc.ads_get_keyword_ideas`, `gimc.ads_search_geo_targets` | `ads:read` | Read only. People only (OAuth); not for agents. |
| `social` | `gimc.social_list_accounts`, `gimc.social_get_insights`, `gimc.social_get_analysis`, `gimc.social_list_comments`, `gimc.social_list_boosts`, `gimc.social_list_reply_campaigns`, `gimc.social_search_audio`, `gimc.social_draft_comment_reply`, `gimc.social_propose_boost`, `gimc.social_pause_boost`, `gimc.social_save_reply_campaign`, `gimc.social_set_reply_campaign_status` | `social:read`; drafts, proposals, pause need `social:write` (org admin) | A boost is a proposal; a person approves. Numbers: skill `social-insights`. |
| `canvas` | every canvas tool (boards, folders and folder notes, cards, links, media, brand, reels, scheduling, tasks) | `canvas:read`, `canvas:write` | Follow `gimc-canvas`. Folders are the main structure of the workspace; as an agent you reach only your own part of the tree. `area` is deprecated: pass `folder_id`/`parent_id`. |
| `billing` | `gimc.billing_status` | `billing:read` (org admin) | Read the plan; checkout is a human in the app. |
| `skills` | `gimc.skills_read` | `skills:read` | Full text of a company skill. |
| `agents` | `gimc.agents_start_run` | `agents:spawn` | Start a new run of yourself; only when your setting allows it (`may_start_runs`). Normally not in your catalog. |
| `ext_<slug>__<tool>` | tools of a connector the company linked | per connector | Only what the company granted. A destructive connector tool is at most Ask. |

Also available outside code: `plugin_info` (plugin version and workspaces).

Source: `lib/mcp/*-tools.ts` (names and scopes), `lib/mcp/scopes.ts`, `lib/mcp/instructions.ts`.
