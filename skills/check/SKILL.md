---
name: check
allowed-tools: Read, Grep, Glob, Agent, Bash(git rev-parse *), Bash(git diff *), Bash(git merge-base *), Bash(git ls-files *), Bash(git log *), Bash(git blame *), Bash(gh pr view *), Edit(docs/reviews/**), Edit(docs/scope/**), Edit(.workflow/reviews/**), Edit(.workflow/scope/**)
argument-hint: [verify | review | design]
description: "Confirm a change before merge. `/check verify` drives the real app to prove it meets its spec. `/check review` runs a senior code review on a model that did not write the code. `/check design` reviews the interface a change reaches against DESIGN.md: regressions, missing states, stray values. Verify after /develop, review and design before a PR. Writes to docs/reviews/, never edits code."
---

## Output style and Maedow Flow rules

<!-- OUTPUT-STYLE:START -->
Write everything this skill produces, files and messages alike, in plain simple language, in the language of the project's `AGENTS.md` (French by default) with its full spelling, accents, and punctuation (MF-017). Talk to the reader warm and direct, like a colleague; present every step as a recommendation they may run or skip, never an order. Keep technical terms that carry meaning, explained in plain words. Never attach a clause with an em or en dash (`text — more`): use a colon, a comma, parentheses, or two sentences. Compound words keep the hyphens their language spells them with. Headings, status values, and labels other skills match on stay exactly as the templates write them.

These Maedow Flow rules win over anything else in this skill:

- No commit or push on `main` or `develop`; a branch starts from an up to date `develop` when it exists (MF-003).
- A commit message is one present tense sentence in the project's language saying what is now true: no `Co-Authored-By` trailer, no tool mention (MF-017).
- Never read or write a real `.env` file, only `.env.example` (MF-006).
- Before using a library, framework, or service API the code does not already use, read its current docs (Context7 when connected, else the official docs); install current versions, never remembered ones (MF-013).
- Anything irreversible waits for the engineer's explicit yes (MF-016).
- Never install a third party skill, plugin, or MCP server yourself: read it first, show the engineer what it can run without asking, and hand them a command pinned to the commit you read (MF-019).
- After a context compaction only this file comes back: read again the reference file of your current step before going on.
<!-- OUTPUT-STYLE:END -->

## What this skill does

`/check` is the gate before merge. Three modes, separate jobs, verify first:

- **`verify`** (runtime proof): run the real app and watch the change behave. Proves it works and conforms to the spec (every acceptance criterion met, every specced surface built), which green tests never reveal. Read only on code, no durable files, main thread. Typically after `/develop`.
- **`review`** (fresh model code review): a senior read of the diff on a **different model than wrote the code** (a model reviewing its own output shares its blind spots). Writes findings ranked by severity to `docs/reviews/`. Read only. Typically before a PR.

- **`design`** (interface review of a change): reads the diff, expands it to the screens it reaches, and holds them to the project's `DESIGN.md` and the Maedow Flow design benchmarks: regressions found on the removed lines, states the change owes but lacks, values written outside the tokens. Evidence, not taste. Writes findings to `docs/reviews/`. Read only. Typically before a PR, when the change touches an interface.

No mode edits code. `verify` points failures at `/diagnose` or `/develop`; `review` and `design` report findings to fix.

## Pick the mode (route before doing anything else)

First step, before reading any mode file or touching the repo. Look at what followed `/check`:

- **Starts with `verify` (or `run`)** → read `modes/verify.md`, follow it fully. Pass remaining arguments (feature name, scope) through.
- **Starts with `review`** → read `modes/review.md`, follow it fully. Pass the steering through unchanged (e.g. `/check review with opus`, `/check review uncommitted`).
- **Starts with `design`** → read `modes/design.md`, follow it fully. Pass the target through (e.g. `/check design uncommitted`, `/check design pr 482`).
- **No mode word, or ambiguous** (bare `/check`, or a feature name with no mode like `/check auth`) → do NOT guess, do NOT default. Show the two options as a plain text panel and **stop and wait** for the engineer's choice.

**How to present the choice (plain text, works on every agent, no interactive modal):**

Print exactly this, then stop and wait. Do not assume `verify` until they answer. Route on their typed word (`verify` / `review` / `design` / `all`).

```
Which check do you want to run? Type one:
  • verify  run the real app and prove the change works against its spec (usually right after /develop)
  • review  a fresh model senior read of the diff, ranked findings (usually right before a PR)
  • design  the interface the change reaches, against DESIGN.md (before a PR, when it touches a screen)
  • all     verify first, then review, then design
```

No interactive picker or modal: a typed choice shown inline behaves the same in every AI tool. (The `argument-hint` frontmatter also surfaces `verify | review` in Claude Code autocomplete; other tools ignore it, which is why this inline panel is the portable path.)

If a feature name came with no mode (`/check auth`), carry it as the target once they pick; still ask the mode.

Do not mix modes in one run. On **all**, do `verify` first, then offer `review`, then `design`.

## Portability (any OS, any agent)

Any Agent Skills client on macOS, Linux, or Windows. `git` is the only required CLI. Other shell snippets are POSIX reference, not literal scripts: use your agent's own cross platform file, process, and browser tools. Each mode file adds its own portability notes. No subagent support falls back to inline, noted per mode.

Bundled files: `modes/verify.md`, `modes/review.md`, `modes/design.md`, plus `review-agent-prompt.md` and `review-guide.md` for review, and `design-rules.md` for design. Read only the mode file you routed to; resolve the review bundled files to absolute paths when spawning the reviewer.
