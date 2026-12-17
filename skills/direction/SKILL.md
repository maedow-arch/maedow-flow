---
name: direction
allowed-tools: Read, Grep, Glob, Agent, AskUserQuestion, Bash(git status *), Bash(git rev-parse *), Bash(git log *), Edit(docs/design/**)
argument-hint: [resume | redo]
description: "Find a product's visual direction with the engineer, before its first screen or for a redesign: a brief in their words, real references from connected sources (Mobbin, Refero, Inspo), two or three directions rendered on the product's key screens, rounds of feedback until they say it is the one, then DESIGN.md. Never picks for them. Writes to docs/design/ and DESIGN.md."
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

`/direction` runs the Direction step of Maedow Flow's Design page as a conversation. The engineer and the agent build a visual direction together, one the product owns, instead of the agent proposing its own taste. It ends with a `DESIGN.md` the engineer has validated (MF-018), which every later session reads as a decision.

It is the gate before the first screen from the `Alpha` tier on, and the way into a redesign. `/develop` stops and points here when `DESIGN.md` is missing; `/check design` raises the same finding.

**The agent never chooses the direction.** It asks, searches, proposes, renders, measures and writes; the engineer decides at every gate. A direction the engineer has not picked in so many words is not picked.

**Taste comes from outside the agent.** Left alone, an agent's design falls back on the same few looks whatever the subject (the look defaults, in `steps/directions.md`). So references come before directions, real products before invention, and the sources the engineer connects before anything the agent finds on its own.

## The record, and resuming

Everything the conversation settles goes into `docs/design/direction.md`, as it is settled: the brief, the sources, the references kept with what each gives, the directions, every round of feedback, the decision. Previews go in `docs/design/directions/`. Two reasons:

- **Connecting an MCP server usually needs a new session.** The engineer connects a source, restarts, runs `/direction resume`, and the conversation picks up at the step it left, with nothing asked twice.
- **The next session reads the decision, not just its result.** `DESIGN.md` says what was chosen; the record says why, and what was turned down.

Read the record first when it exists. `/direction resume` (or no argument with a record in progress) continues at its `Status:` line. `/direction redo` starts a new record and keeps the old one beside it, dated.

## Before step 1

1. **Read the context.** `AGENTS.md` (the product, the tier, the stack), `docs/scope/` if present (who it is for, the key screens), `DESIGN.md` if present.
2. **Name the situation in one line:**
   - **New direction**: no `DESIGN.md`, or a provisional one (`description` starting with `Provisional` or `Provisoire`).
   - **Redesign**: a validated `DESIGN.md` the engineer wants to replace, wholly or in part. Ask what they reject in it, in their words; that list starts the brief.
3. **The branch.** This skill writes `docs/design/` and, at the end, `DESIGN.md`. On `main` or `develop`, propose `git switch -c feat/direction` from an up to date `develop` (MF-003) and wait for the engineer to run it or say yes.

## The steps

Run them in order. Each ends at a gate: the engineer's answer, written to the record, before the next step starts. Read each step's file when you reach it, not before.

1. **The brief** (`steps/brief.md`). Who it is for, the feeling it must leave, three to five words, and the "must not look like" list. Their words, not yours. Gate: the engineer confirms the brief as written.
2. **The sources** (`steps/sources.md`). Which reference sources and design skills are connected, which are missing, and the offer to connect them. Connecting beats searching the web: the web is the last resort, and only if the engineer picks it. Gate: the sources are settled (connected, declined, or replaced by screenshots the engineer drops).
3. **The references** (`steps/references.md`). Five real, shipped products that solve the same problem, found in the connected sources, shown one by one. The engineer keeps or drops each, and a sentence says what is taken from each kept one. Gate: at least three kept.
4. **The directions** (`steps/directions.md`). Two or three, each born from the kept references and the brief, each with a short plan reviewed against the look defaults, each rendered on the product's two key screens with its real content, measured for contrast, and looked at before it is shown. One comparison page per screen (`picker.html`) switches between them at full size; each comes with when it wins and what it costs, never with a favorite. Gate: the engineer picks one, or combines two and says what they take from each.
5. **The rounds** (`steps/converge.md`). Refine the picked direction on the engineer's feedback, round after round, on the same two screens. No new direction unless asked. Each correction becomes a rule, with the engineer's words and a reason never invented. Gate: the engineer says it is the one.
6. **`DESIGN.md`** (`steps/converge.md`, last part). Write it from the chosen direction, with the looks kept on purpose and their reasons, then run the format lint and the color check, and render it as a board (`docs/design/planche.html`). Gate: the engineer validates the board and the file.

A step the engineer wants to skip is skipped, and the record says so, with its consequence in one line (no references: the directions rest on the agent's taste alone).

## Hand off

When `DESIGN.md` is validated, say what comes next, as recommendations:

- **New direction**: the base components, then the first screen, with `/develop`.
- **Redesign**: the code still carries the old values. `node .github/scripts/design.mjs` lists them; migrating them is its own lot (`/scope`, then `/develop`), never folded into this one. Until it lands, the new `DESIGN.md` turns the CI's color check red: the direction's pull request cannot go green alone, and loosening the check or piling up exceptions is no way out. So the migration lot starts from a branch taken off the direction's branch, and opens the one pull request to `develop` once the check passes, the direction's commit first.
- Commit `docs/design/` and `DESIGN.md` on the branch (one present tense sentence, no trailer); for a new direction, then a pull request to `develop`. `/sync` records the decision in `AGENTS.md` if the project's conventions change.

## What this skill never does

- Pick the direction, treat silence as a pick, or name a favorite.
- Interpret an answer that reads two ways (a name close to two directions, "that one"): it asks which one, in one short question, before rendering anything.
- Show a direction it has not rendered and looked at, or a text color it has not measured.
- Search the web for references before the engineer has picked that option.
- Install or connect a skill or an MCP server itself (MF-019): it reads, shows what the tool can run, and hands over the vendor's command.
- Ship a reference's assets: screenshots of third party products are references, never material for the product.
- Touch the product's code. Previews live in `docs/design/directions/`, outside the build.
