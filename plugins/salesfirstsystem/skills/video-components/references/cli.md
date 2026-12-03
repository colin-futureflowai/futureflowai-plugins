> Adopted from HeyGen Hyperframes skills v0.9.61 (`hyperframes-cli/SKILL.md`), Apache-2.0. Sales First System-specific rules are in motion-design/SKILL.md and video-components/SKILL.md and win where they differ.

**Running the CLI:** every `npx hyperframes@0.9.61 <command>` here runs the pinned CLI in a project copied from `assets/starter/` (after `npm install`), with `HYPERFRAMES_NO_TELEMETRY=1`, `HYPERFRAMES_NO_UPDATE_CHECK=1` and `HYPERFRAMES_SKIP_SKILLS=1` set. The starter's npm scripts (`npm run check`, `inspect`, `stills`, `render`) wrap the commands Sales First System uses most.

# HyperFrames CLI

Run `npx hyperframes@0.9.61 <command>` as above, never a project's own scripts or wrapper unless the person names that command. It needs Node.js 22+ and FFmpeg. Every command has `--help`; most take `--json`, and a failure prints `✗ …`, a `Fix:` line and exits non-zero.

The version is pinned: do not act on an update notice (`_meta.updateNotice`) and never run `upgrade` or `update`.

## Commands by job

| Job | Commands |
| --- | --- |
| Start | copy `assets/starter/` (it replaces `init`); `capture <url>` |
| Read a project | `info`, `compositions`, `timeline --json`, `docs <topic>` |
| Check it | `lint` while writing; `check --json` as the gate (lint, runtime, layout, contrast) |
| Look at it | `snapshot` (`--at <t,…>`, `--range START,END`, `--composition <id>`, `--zoom`, `--angle`, `--against <video>`), `keyframes`, `compare`, `audio` |
| Edit the timeline | `timeline` with `move`, `trim`, `split`, `set`, `duplicate`, `delete`, `apply`, `undo`, `ids` |
| Media and sound | `media-treatment`, `grade-compare`, `remove-background`, `tts`, `transcribe`, `beats`, `normalize-audio` (`media/media-use.md`) |
| Show and ship | `preview`, `render` |
| Upkeep | `doctor`, `browser`, `clean` |

`captions` is not a command: run `transcribe`, then read [motion-design → captions.md](../../motion-design/references/captions.md).

`validate`, `inspect` and `layout` are deprecated aliases of `check`; `events` is skills' own telemetry. Don't run them.

## The loop

1. Write, then `npx hyperframes@0.9.61 lint` after the first pass and after structural changes.
2. `npx hyperframes@0.9.61 check --json` and fix every error. While a lint error remains the layout and contrast audits don't run; "0 samples" means nothing was checked. Contrast failures carry a `suggestedColor`. A finding at a single sample (an entrance in flight) is info; a 3 s+ video with no visible change fails `sweep_static`.
3. `npx hyperframes@0.9.61 snapshot` and read the PNGs (under `.hyperframes/artifacts/snapshots/`): that is how you see the video. With sub-compositions, snapshot a midpoint of every scene; tiny unstyled content or a missing hero is a mount defect ([format.md](format.md)).
4. `npx hyperframes@0.9.61 preview --background`, check the URL answers 200, give the person the project URL and wait, unless they asked for the file or for no stops. Passing checks alone is not a reason to render.
5. Time to render (step 4): `npx hyperframes@0.9.61 render --quality looks -o out.mp4` (`draft` while iterating, `delivery` for the final). Confirm the file is non-empty and its `ffprobe` duration matches the root `data-duration`, then look at decoded frames.

"This element" or the current selection: `npx hyperframes@0.9.61 preview --context --json --context-fields selection`; `no-selection` means ask them to click it.

## Edit the timeline

These are the edits Studio itself makes, so the result stays in Studio's shape.

- `timeline --json` lists clips with absolute `absStart`/`absEnd`, owning `file` and the `#id` ref the edit commands take (`timeline ids` stamps missing ids).
- `timeline move|trim|split|set|duplicate|delete <ref> … --plan --json` previews one edit; run it again without `--plan`. `--start`, `--end`, `--duration` set one edge or the length.
- An edit is refused when the clip would overlap a neighbour (`--overwrite`, or move the neighbour first) or end past its composition: raise the root's `data-duration` first. No command changes `data-duration`.
- Several edits at once: a JSON file such as `[{"verb": "move", "ref": "#outro", "time": "9"}]`, then `timeline apply plan.json --json`. Each run prints a `receipt`; save it and `timeline undo receipt.json` reverts it.

## Project history

Every write is kept and can be undone. At the start of a turn, `npx hyperframes@0.9.61 history begin --who <you> --label "<plan>"`, then `history --since mine --who <you>` to see what the person changed; build on their edits. A check failed or they say it got worse: `history undo --who <you>`, never hand-edit back. End the turn with `history end`.

## Render where

| Need | Command |
| --- | --- |
| Local | `render --quality looks -o out.mp4` (`draft`, `delivery`) |
| Reproducible container | `render --docker --strict -o out.mp4` |
| Batch from variables | `render --batch rows.json -o "renders/{name}.mp4"` |

A 30 s film renders in a minute or two: run it in the foreground. Detach only a render longer than your tool's timeout (`HYPERFRAMES_RENDER_DETACHED=1`, its own group, output to a log) and wait with `until grep -qE 'Render (complete|failed)' render.log; do sleep 5; done`, never `pgrep -f`, which matches its own loop and waits until the tool times out.

## When a command fails

| Symptom | Fix |
| --- | --- |
| Chrome missing or won't start | `npx hyperframes@0.9.61 browser ensure`; `doctor --json` always exits 0, gate on `.ok` |
| A heavy page isn't ready in time | Raise `--timeout` on `check` or `snapshot` |
| Unusual codec looks blank | Keep `--proxy` on (the default) |
| Render slow on Linux | The summary's second line says `screenshot` + `software gpu`: the slow path |
| `capture` fails or writes `BLOCKED.md` | Take nothing from its partial files; retry into a new `-o` folder |
| Disk tight | `clean --dry-run`, then `clean`; never delete `.hyperframes` (it holds history) |

## References

Read the row before running its command.

| Commands | Read |
| --- | --- |
| `init`, `capture` | [init-and-scaffold.md](init-and-scaffold.md) |
| `lint`, `check`, motion sidecars, `snapshot` | [lint-validate-inspect.md](lint-validate-inspect.md) |
| `compare`, `grade-compare`, `render --batch` | [compare-and-batch.md](compare-and-batch.md) |
| `beats` | [beats.md](beats.md) |
| `preview`, `play`, `render`, Studio context | [preview-render.md](preview-render.md) |
| `doctor`, `browser` | [doctor-browser.md](doctor-browser.md) |
| `info`, `compositions`, `timeline`, `docs` | [upgrade-info-misc.md](upgrade-info-misc.md) |
| `--strict` flags, run ids, `clean`, shader lint, JSON paths | [conventions.md](conventions.md) |
| `keyframes` | [motion-design → motion.md](../../motion-design/references/motion.md) (Seeing motion) |
| Composition format, runtimes, path tracing | [format.md](format.md), [runtimes.md](runtimes.md), [path-tracing.md](path-tracing.md) |
| Media: find, make, treat and mix | [media/media-use.md](media/media-use.md) |
