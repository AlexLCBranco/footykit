# footykit — working rules for Claude

Read PROJECT.md first.

## Vercel requests are a budget (owner's rule, 2026-11-24)

Vercel's free plan gives 1M CDN requests per rolling 30 days, shared by all the owner's projects; going over pauses
all of them. Every page, file, API call and prefetch on a `*.vercel.app` site (including the gauntlet's `/football/`)
counts; local runs cost nothing.
- The full test suite (unit and Playwright) runs **locally**, against a local production build. Never run it against
  the live site unless the owner asks.
- After a push the live site gets only a **small smoke check**: load it, check the version, at most one throwaway
  create + delete. Tens of requests, not thousands.
- Check the live `/version.json` at most every 30 s, and stop as soon as it shows the new version. Don't open live
  pages to look around when a local run shows the same thing.
- Scheduled jobs that touch the live site (`freshness.yml` every 4 h, `snapshot.yml` every 3 h, both via
  `scripts/check-live.ts`) stay at a handful of requests per run: freshness 2, snapshot's wait at most 10 (one look
  every 30 s). `tests/check-live.test.ts` guards this.

## Feature backlog, built list and ideas (owner's standing workflow, updated 2026-11-15)

Three lists, never mixed:
- `FEATURE_BACKLOG.md`: planned work only. Nothing built is ever in it. It is the only list of planned work:
  "next", "queued" or "plan" sections in other docs are history, not the plan.
- `BUILT.md`: shipped work only, newest first.
- `IDEAS.md`: ideas the owner mentioned that are not planned (maybe later, maybe never). Never built from directly.

The owner's messages. Always read the lists from `main` on GitHub, never from your local checkout or branch
(Claude Code sessions run on a branch made at session start, so `git pull` there does NOT bring in backlog
items added later): run `git fetch origin main`, then read with `git show origin/main:FEATURE_BACKLOG.md`
(same for `BUILT.md` and `IDEAS.md`). Before building, merge `origin/main` into your branch.
- "build what's planned" / "build the backlog": build only the items under Ready in `FEATURE_BACKLOG.md` on
  `origin/main`. If there are none, say "Backlog is empty" and stop. Never build from `IDEAS.md`, `PLAN.md` or
  any other doc, and never fill gaps in a spec with your own defaults: ask.
- "what's planned" / "what's in the backlog": read `FEATURE_BACKLOG.md` only. List each item as
  `FK-n — title — one plain sentence on what changes in the app`. Build nothing.
- "what's built" / "what shipped" (maybe "since <date>" or "last N"): read `BUILT.md` only and list it.
- "ideas" / "what ideas": read `IDEAS.md` only and list it as `I-n — idea`.
- "next batch" / "build the backlog": the top batch only, then stop (see "Batches"). "build Batch X": that batch
  only. "next": the top item only. "build FK-n": that item only.
- "promote I-n": cut it from `IDEAS.md` and add it at the bottom of Ready in `FEATURE_BACKLOG.md` with the next free
  FK ID and a `From I-n` line. Build it only if the owner also asks for that.

Before building, list the IDs and titles you are about to build, in plain words.

When an item ships: in the same commit/PR as the code, cut it from `FEATURE_BACKLOG.md` and add it at the top of
`BUILT.md` under that day's `## <YYYY-MM-DD>` heading (one heading per day, newest first) as
`- FK-n — title (v<version>)`, then at most one plain sentence on what the owner sees. An item is never in both files. IDs are
never reused. Work shipped without a backlog item (a direct request, a fix) gets the same line without the ID:
`- title (v<version>)`. Housekeeping the owner can't see (handoff notes, pins, test-only or CI fixes, docs) goes under a
`### Internal` subheading at the bottom of that day, not in the main list. The same format is used in every one of
the owner's repos, so `gauntlet` can merge them into one `ALL_BUILT.md`.
Follow this file's other rules (branches, tests, version bump) as usual.

When the owner mentions something that isn't to be built now (an aside, "later", "someday", "maybe"), add it at the
bottom of `IDEAS.md` as `- I-n — the idea in plain words (YYYY-MM-DD)` and say so in the report. Never put an idea
in the backlog yourself.

If an item is unclear or blocked, don't guess: leave it in `FEATURE_BACKLOG.md` with a `Blocked:` note saying what's
missing, and continue with the next one. Don't add, rewrite or reorder backlog items yourself; only remove shipped
ones, add `Blocked:` notes and turn them into `**Unblocked**` lines (see "backlogkit formats"). End with a short report: built / blocked / ideas added / what the owner must test by
hand (only what couldn't be automated). Also save that report at the top of `REPORTS.md` (newest first: date, item IDs, the report text) in the same commit, so the owner's Claude chat can read it without a paste. A pasted prompt overrides this section.

Guard: `scripts/check-lists.mjs` runs with the checks (inside `npm run check-version`, in CI) and fails if an ID is both planned and built, an
ID repeats, or package.json's version has no `BUILT.md` entry. Fix the lists, never the check.

## Batches: one session builds one batch (owner's rule, 2026-12-05)

Why: a session that builds many items fills its context, gets summarised, forgets its own earlier decisions and
costs the owner far more usage. Short sessions are cheaper and make fewer mistakes.
- Every item under Ready has a `**Batch:** <letter>` line right under its `**In short:**` line. Batches are chosen
  in Claude chat when the spec is written (2 to 4 items that touch the same part of the app). The items of a batch
  sit together in the file, in build order. Never change a batch letter or move an item between batches. An item
  with no `**Batch:**` line is a batch of its own.
- "The top batch" is the batch of the first item under Ready that is not blocked. One session builds one batch and
  nothing else. When the batch is closed out, stop, even if the owner's first message said "build the backlog" and
  even if there is room left. The report names the batches still waiting.
- Blocked items in the batch are skipped as usual (or unblock themselves, see "backlogkit formats") and stay in the
  backlog with their batch letter.
- The build runner's sessions (rule of 2026-12-28; the message says "The build runner started this session"): the IDs
  the message names are the whole job. Items of the same batch with a `Blocked:` line are left out on purpose; they are
  not a difference. Nobody will answer a question, so never end on one: a question for the owner goes in that item's
  `Blocked:` line. If a named ID is not under Ready on `main`, or is still blocked, leave it, build the other named ones,
  and list what was left and why at the end of the report. Build nothing only when none of the named items can be built.
- The chain message (backlogkit BL-86; it starts with "Build these batches one after another"): the chat that gets it is
  a foreman and builds nothing itself. For each batch the message names, in that order, it starts one fresh sub-agent
  (never a fork: a clean memory is the point), tells it which batch and IDs to build by this file's rules, and waits
  until it is done, touching nothing in the folder meanwhile. The sub-agent is that batch's one session: its own full
  check, one push, its report in `REPORTS.md`. It must not end its turn before the check has ended and the push is done:
  it starts the check in the background, writing to a log, and looks at that log in one waiting command.
  Items the message calls stuck are left out on purpose; they are not a difference. The foreman keeps only the ten
  lines of each report and never answers a `Blocked:` question. It checks on `origin/main` that the batch really was
  pushed, and stops the chain at the first batch that was stopped, failed its check or built nothing. It also writes
  the chain's two lines, at the top of `REPORTS.md` (make the file if there is none), each a heading with nothing under
  it, committed and pushed at once and alone. backlogkit reads them (BL-87), so keep them exact; an item with no batch
  is named by its ID:
  before the first batch `## <YYYY-MM-DD> — Chain started: Batch A, Batch Q, BD-9`, and at the end
  `## <YYYY-MM-DD> — Chain ended: built all 3` or
  `## <YYYY-MM-DD> — Chain ended: built A, Q · stopped at BD-9: <why, in one sentence>` ("built none" when none was).
- Never work through an auto-compact. If the session's context is past about half, or it has been summarised once,
  finish the item in hand, close out what is finished, stop, and say which items of the batch are left.
- One item at a time: finish an item and commit it (code, version bump, lists) before touching the next. Never
  leave edits of the next item in the tree while testing or pushing the one before.
- After editing a list file (`FEATURE_BACKLOG.md`, `BUILT.md`, `IDEAS.md`, `REPORTS.md`), check with `git diff --stat`
  that it really changed before you commit: an edit can fail silently (it has, on Windows line endings).
- Tests while building an item: only that item's own tests (`npx vitest run <its test files>`,
  `npx playwright test <its spec>`). The full check (lint, typecheck, `npm test`, `npm run e2e`,
  `npm run check-version`) runs once per batch, on a clean tree, before the push.
- Never start a test command in watch mode. Give every test command a time limit of 10 minutes; if it is still
  running then, stop it, find out why, and say so in the report.
- Only one full check runs on the PC at a time (backlogkit BL-76). At closeout, run each command of the full check as
  `node scripts/full-check.mjs "<command>"`, in the background: it first waits for another repo's check to end. The
  10 minutes count from its "Running now" line, and it stops the command itself then. Tests while building an item do
  not go through it. If it waited, the report says so ("waited 12 min for calendarkit's check"). The script is the same
  in every repo: change it in backlogkit only.
- Closeout, once per batch: full check, one push, one live version check (see the Vercel budget), lists and
  `REPORTS.md` as in the section above, then a report of at most ten lines.
- The report's heading in `REPORTS.md` names the batch: `## <YYYY-MM-DD> — Batch A: <the IDs built>` (backlogkit
  reads it).

## backlogkit formats (owner's rule, 2026-11-19; same text in every repo)

backlogkit (the owner's site that shows every repo's lists) reads these lines; keep them exact.
- Specs: every item in `FEATURE_BACKLOG.md` has, as the first line under its `### ID — title` heading,
  `**In short:** <one plain sentence: what the owner will see change, no code words>`. If nothing visible changes,
  say so ("Nothing changes on screen: ...").
- Blocked: a `Blocked:` line means the item can't be built yet. "build the backlog", "next batch" and "next" skip
  blocked items (they stay where they are) until they are unblocked. There are two kinds (rule of 2026-11-24):
  - It waits only for other items: write it with no question, naming each item's repo and ID, like
    `Blocked: waits for footykit FK-76, calendarkit CK-34`. It unblocks itself: on "build the backlog", "next batch",
    "next" or "build <ID>", look each one up in that repo's `BUILT.md` on GitHub's `main`. When all have shipped,
    replace the line with `**Unblocked (YYYY-MM-DD):** footykit FK-76 shipped (v0.87.0)` (every item, with its
    version) and build the item in that same run; say so in the report. Otherwise it stays blocked.
  - It asks the owner something: write the question with a "?". It waits on the owner, even when every item named in
    it has shipped. An answer replaces the line with `**Answered (YYYY-MM-DD):** <the question> → <the answer>`; from
    then on the item is built normally.
  Every item an item needs first must be written by ID in its `Blocked:` line, also when the line is mainly a question
  to the owner: backlogkit's Stuck section and Build order page only see the IDs written there, and say when they
  have shipped.
- Ideas: every idea in `IDEAS.md` ends with one reason tag saying why it isn't planned: `[why: waiting]` waits on
  something (a data source, a key or account, another feature, an outside event; the idea's text says which),
  `[why: decision]` needs the owner to decide something, `[why: too-big]` needs splitting first, `[why: later]` not
  important yet, `[why: never]` probably never. Tag only from what the owner said; if he gave no reason, leave the tag
  off (backlogkit shows it under "No reason yet"). The owner can also set it from backlogkit.

## Rules a 5-year-old can read (owner's rule, 2026-11-20)

Whenever a feature shows or depends on a competition's rules (who goes through, tie-breakers, how pairings are set,
away goals, anything), the app explains them so a 5-year-old understands in one read: short sentences, everyday words,
no jargon or abbreviations left unexplained, one rule per line, and a worked example with real teams where it helps.
The owner follows football closely and still could not find the 2026 World Cup's third-place rules explained anywhere:
if he has to look a rule up outside the app, the feature is not done. Applies to every feature and every competition.

## A 5-year-old must understand it (owner's rule, 2026-11-20; same text in every repo)

Everything the app shows must be easy for a 5-year-old to understand in one read: rules, labels, statuses, buttons,
help, empty states and errors. Short sentences, everyday words, no jargon or abbreviations left unexplained, one idea
per line, and a worked example with real data where it helps. If the owner has to look something up outside the app,
or ask what something on screen means, the feature is not done. Applies to every feature.

## Deploying (backlogkit BL-74, 2026-12-22)

Vercel allows 100 deployments a day for all the owner's projects together, so its automatic deployments are off for `main`
(`vercel.json`). The `deploy` workflow (`scripts/deploy.mjs`) starts one per push through a Deploy Hook (secret
`VERCEL_DEPLOY_HOOK`), unless the push only changed list files (`FEATURE_BACKLOG.md`, `BUILT.md`, `IDEAS.md`, `REPORTS.md`).
- A push of only list files puts nothing live, so there is no new deployment or commit to wait for after it.
- A red `deploy` check means that push is not live. By hand: GitHub → Actions → deploy → Run workflow.
- Never write `[skip ci]` in a commit that changes the app: it skips the `deploy` workflow too.
- A workflow that pushes to `main` itself (`GITHUB_TOKEN`) starts no other workflow: it must run `scripts/deploy.mjs`.
