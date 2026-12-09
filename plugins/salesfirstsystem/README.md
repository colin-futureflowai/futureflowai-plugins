> **Deprecated.** This plugin (salesfirstsystem) has moved: run /plugin marketplace add colin-futureflowai/salesfirstsystem-plugins and /plugin install salesfirstsystem@salesfirstsystem, then run /plugin uninstall salesfirstsystem@gimc (remove only the old salesfirstsystem@gimc, never the new plugin).

# Sales First System

Sales First System is a plugin that brings 54 content skills (hooks, reels, carousels, captions, research and more) and
Sales First System's own skills together with a connection to your Sales First System workspace. When you ask for it, a skill puts its
result as a card on your Sales First System canvas, so the whole content process stays in one place. Version 1.27.0.

## Skills at a glance

| Group | What for | Skills |
|---|---|---|
| Research | Trends, competitors, audience, sources and memory. | `agent-reach`, `ai-brain`, `audience-personas`, `competitor-positioning`, `competitor-teardown`, `content-research`, `hashtag-keyword-research`, `positioning-audit`, `social-listening`, `social-proof-mining`, `trend-spotter` |
| Strategy and planning | Pillars, calendars, series, campaigns, briefs and budgets on paper. | `best-time-scheduler`, `campaign-brief`, `community-engagement-plan`, `content-calendar`, `content-pillar-builder`, `cross-platform-distribution`, `going-viral`, `influencer-partnerships`, `paid-social-brief`, `series-planner`, `utm-campaign-plan` |
| Create | Hooks, scripts, reels, carousels, captions, covers and ready-to-use builds. | `b-roll-shot-list`, `canvas-builds`, `caption-and-hashtags`, `carousel-builder`, `content-factory`, `content-repurposer`, `cover-thumbnail-brief`, `cross-platform-reformatter`, `cta-writer`, `linkedin-thought-leadership`, `motion-design`, `on-screen-text-writer`, `reel-builder`, `reel-scripter`, `story-sequencer`, `ugc-creator-brief`, `video-components`, `viral-carousel`, `viral-hook-writer`, `x-thread-strategy` |
| Plan and publish | Approval, the content calendar and posting at the platform. | `content-planning`, `social-ads`, `week-planner` |
| Measure | Numbers, audits, readouts and retrospectives. | `analytics-readout`, `bio-profile-optimizer`, `content-audit`, `launch-retrospective`, `marketing-report`, `profile-conversion-audit`, `reel-analyzer`, `social-analytics-report`, `social-insights` |
| Engage and outreach | Comments, DMs, collaborations and creators. | `collab-outreach`, `comment-mining`, `creator-outreach`, `dm-script-writer`, `social-engagement` |
| Brand | The brand and design system of a folder. | `brandbook`, `style-extractor` |
| Sales and leads | Finding and enriching leads and turning a good test into a recurring feed. | `leads-apify` |
| Automate | Automations as a draft: triggers, steps, own code, approvals with a decision form, testing and debugging. | `automations` |
| Platform | Working with the platform itself: inbox, calendar, Ads, sequences and approvals. | `platform` |
| Hub | Canvas rules and which skill takes the next step | `canvas` |

## What this plugin connects to

- **Sales First System (MCP server)**: `https://app.salesfirstsystem.com/api/mcp`. The `canvas` skill uses it to read your canvas boards and to
  create cards, lines and media on them. You sign in with your own Sales First System account the first time; nothing is
  sent before you sign in. The plugin only sends what you ask a skill to put on the canvas: the card text, and media you
  choose to attach. It does not collect anything else and has no analytics of its own.
- **Skills never put anything on the canvas without a request.** The canvas never blocks a skill: without a connection the
  skill still gives its result in the chat.

## External services that skills may mention

The content skills are based on claude-content-skills and describe optional tools. They only call these when you connect
them and ask for that step, and they stop and ask you first if a connection is missing:

- Apify, for tearing down and scraping reels and posts (`content-factory`, `reel-analyzer`) and for fetching a post, reel
  or ad whose style is measured (`style-extractor`).
- Composio, as an Instagram connector to read your own posts, comments and insights (`content-research`,
  `analytics-readout`, `content-audit`). Posting and reply campaigns go through Sales First System.
- Runway (Seedance image-to-video) for acting beats in a reel, billed in your own Runway credits (`reel-builder`).
- Hyperframes (Apache-2.0, pinned at 0.9.61), Chrome and ffmpeg, which run on your own machine to render video
  (`video-components`); Node, Chrome and ffmpeg also measure a source's style (`style-extractor`, its own
  `scripts/measure.mjs`, it opens the page you ask for and what that page loads, all through a guard that refuses private addresses). Hyperframes needs no licence per render; its animation library GSAP falls under
  GreenSock's Standard "no charge" License (free, also commercially, but not open source).
- Research sources through `agent-reach`: Twitter/X, Reddit, YouTube, LinkedIn, GitHub and RSS
  feeds, optionally with Exa, Jina, Groq or OpenAI for search and transcription.

Review the permissions each of these services asks for. This plugin never stores your keys for them.

## License

MIT. The content skills are the unchanged originals by Ootto with a "Put it on Sales First System" section appended; see
`LICENSE` and `NOTICE`. The `brandbook` and `canvas` skills are made by Sales First System.
