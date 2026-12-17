# /check design (interface review of a change)

The `design` mode of `/check`: it reads a change, not a screen, and holds the interface that change reaches to the project's `DESIGN.md` and to the Maedow Flow design benchmarks. Follow it fully.

Its method (scope resolution, blast radius, removed lines, finding statuses) is adapted from Interface Review by Jakub Krehel (MIT, `../../LICENCE-Interface-Review.txt`). Its rules are not borrowed: they are the project's `DESIGN.md` and the benchmarks in `design-rules.md`. It needs no other skill.

## What this mode does

The engineer is asking one question: did this change make the interface worse, or leave it unfinished? Answer that one. Report what the change caused, stay mostly quiet about what it merely touched.

- **Evidence, not taste.** `DESIGN.md` decides the style. A value it declares, a deviation its `Do's and Don'ts` assumes, a density or a voice you would not have chosen: none of them is a finding. A rule broken, a state missing, a regression: those are.
- **Read only on code.** It writes one findings file and never edits code, tests, specs, `DESIGN.md`, or the checkout.
- **Its neighbours.** Correctness, tests, security, and performance belong to `/check review`; whether the screen actually works belongs to `/check verify`. Name such a concern once, point at the mode that owns it, and move on.

## Asks vs acts

Acts without asking. It stops and asks only when there is no change to review (Step 1), never inventing one.

## Artifact ownership

`docs/reviews/<YYYY-MM-DD>-<branch>-design.md`, created by this mode only. Same base rule as `review`: if `docs/` is a published docs site, use `.workflow/reviews/`; always follow whichever base already exists.

## Portability (any OS, any agent)

`git` is the only required CLI; run the `git` lines as shown. Use your agent's own file tools to read and search, and apply branching logic yourself. `gh` is optional: when it is missing or not signed in, skip what needs it and say so. Rendered checks use the browser tools `/check verify` uses, only when they are already connected (Step 8).

## Execution

### Step 1: Resolve the change scope

- `BASE`: `develop` if `git rev-parse --verify develop` succeeds, else `main`, else `master`. `CUR`: `git rev-parse --abbrev-ref HEAD`.
- A target in the arguments wins: a branch, a ref, a range (`a..b`), or `pr <n>` (read it with `gh pr view <n>` and `git diff` against the fetched ref; never check it out). `uncommitted` forces the working tree only.

With no target, resolve in this order and stop at the first match:

1. `CUR` differs from `BASE` and has commits past `git merge-base <BASE> HEAD`: that range **plus** the uncommitted changes. State the commit count and the uncommitted file count separately.
2. The working tree is dirty (`git diff --name-only HEAD`, plus `git ls-files --others --exclude-standard`): the uncommitted changes.
3. Neither: there is no change. Stop and ask (below).

Order matters: checking the working tree first lets one stray edit hide a twelve commit branch.

Exclude lockfiles, snapshots, generated output (`dist/`, `build/`, `.next/`, `coverage/`), vendored code, and binaries, and name what you excluded. Then keep the **interface files**: components, pages, screens, layouts, styles, tokens and theme files, `DESIGN.md`, translation catalogues, icons, and the tests of those. If none remain, stop: "No interface in this change, nothing for a design review. `/check review` covers the rest." Write no file.

**Nothing to review.** Never fall back to the last commit on your own: it is often a merge, or someone else's work. State the facts (the current branch, its base, and the last commit by short SHA and subject), check for an open pull request on the branch with `gh pr view` and offer it first, then offer the last commit or a target they name. Wait for the answer.

### Step 2: Load the rules

1. **The tier.** The feature's own tier tag in `docs/scope/` if set, else the scope header `**Workflow:**`. No scope: a tier `AGENTS.md` states, else `Alpha`, since MF-018 exempts `Prototype` only when it is declared. Say which tier you used and where it came from.
2. **`DESIGN.md`** at the root, read whole: the YAML tokens, the prose, and `Do's and Don'ts` with its assumed deviations. A file whose `description` starts with `Provisional`, or the project language's word for it (`Provisoire`), counts as absent from `Alpha` on.
   - Absent at `Alpha` or above, on a change that adds or changes a screen: one `HIGH` finding, `DESIGN.md` missing (MF-018), located at the project root. Its fix is a lot of its own, never this change: `/direction` (the Direction step of the Design page), or, for a project that shipped screens before it had one, a `DESIGN.md` drawn from what is shipped. Review the rest against the benchmarks alone, and mark the Direction domain `Not reviewed: no DESIGN.md`.
   - Absent at `Prototype`: no finding. Mark Direction `Not reviewed: Prototype, no DESIGN.md`, and apply the benchmarks.
   - Only an older `design.md` (direction in prose, values in the CSS): read it as the direction, take the tokens from the style system, and mention its migration as a separate batch.
3. **The project's idiom.** Platform and stack from `AGENTS.md` (`## Stack`), the style system and where the tokens are declared (CSS variables named by role, a Tailwind theme, a `StyleSheet`), the translation catalogue if there is one. Every fix you propose is written in this idiom.
4. **The contract.** The governing spec in `docs/specs/` if one matches the change: its design section and its acceptance criteria, which list the screen states.
5. **The approved screens.** When `docs/design/direction.md` has `Status: validated`, its `Approved screens:` line names the folder of the screens the engineer approved at the Direction step. A screen this change builds or rebuilds that has its approved version there owes that composition: note the pair for Step 8.
6. Read `design-rules.md` (in this skill's folder, resolved to an absolute path) now: domains, triggers, severity, removed signals, absent states. After a compaction, read it again before going on.

### Step 3: Read the intent

Read the commit messages (`git log --format=%s%n%b <BASE>..HEAD`), the pull request title and body when `gh pr view` answers, and the spec. The stated intent decides what counts as unfinished: a change that claims a new screen owes its states, one that claims a new variant owes it in every state.

Read the whole diff before forming an opinion: a skimmed diff produces findings about code the next hunk already fixed.

### Step 4: Expand to the surfaces it reaches

A changed file is evidence, not the review subject. Review the surfaces it renders in:

- one hop by default: the direct importers and callers of each changed component;
- two hops for tokens, theme values, shared primitives, and `DESIGN.md` itself, where one line reaches the whole product.

Review at most five consumers per changed file: routes and screens first, then the most imported, then the most recently changed. State how many you did not expand. An unstated cutoff reads as completeness.

### Step 5: Read both sides of every hunk

- The `+` side, against the domains of `design-rules.md`.
- The `-` side, against its removed signals. A signal is a lead, not a finding: a removal is a regression only when nothing in the change replaces it.

If the diff changes `DESIGN.md` alongside feature code, that is a finding (MF-018: a `DESIGN.md` change goes on its own branch). If it changes only `DESIGN.md`, review the change of direction itself: contrast of every token pair it touches, roles kept, and the consumers in two hops.

### Step 6: Look for what is missing

A surface review only sees the states that are there. Check `design-rules.md`, section "Absent states", against what the intent claims.

### Step 7: Classify, rank, and cap

- Give every finding one status: `Introduced` (the change created it), `Regression` (the change weakened something that was right), or `Pre-existing` (in the touched code, not caused by this change). Status by what the diff touched, not by which file the line sits in; when it matters, confirm with `git blame -L <line>,<line> <BASE> -- <file>`.
- Severity and escalation triggers come from `design-rules.md`. A confirmed `Regression` against a trigger is `HIGH`.
- One root cause is one finding, with every confirmed location in the same row. A token or shared component fix outranks the same symptom in one leaf.
- At most 15 `Introduced` and `Regression` findings, triggers first; say how many the cap left out. A cap may shorten a report, never hide a `HIGH`.
- At most 3 `Pre-existing` findings, highest first, outside the cap and outside the verdict.
- Every finding cites `path:line` on the reviewed head and shows the current code. Propose the cheapest fix that works (`design-rules.md`, "Prefer the cheaper fix").

### Step 8: Verify what can be verified

- **Static, always.** Compute the contrast of every color pair the change introduces or modifies from its token values, and give the ratio. Check spacing values against the scale, font families against the two `DESIGN.md` allows, durations against the motion tokens. Run the project's own design checks when they exist (`npx -p @google/design.md designmd lint DESIGN.md`, `node .github/scripts/design.mjs`) and report the result.
- **Rendered, on request.** When the engineer asks for it, or the project exposes a cheap preview and a browser tool is already connected (Playwright MCP, Chrome DevTools MCP), check the claims that need a screen: 320 px width, 200 % zoom, keyboard path and visible focus, reduced motion, dark mode. Never install a browser tool yourself (MF-019): name it and the command, as `/check verify` does.
- **Side by side with the approved screen**, under the same condition as the rendered checks, for each pair noted in Step 2. Render the built screen and its approved version at 1440 px and 390 px, put them side by side, and compare the layout (what sits where, in what order), the spacing, and the hierarchy (what the eye meets first, the relative size of the titles). A gap the change does not explain is a `Direction` finding, `MEDIUM`; a gap the engineer decided after the validation (in the spec, the record or the pull request) is not one. This is the check that tells a screen built to the tokens from a screen built to the direction.
- **The width you really got.** Headless Chrome keeps its window at about 500 px at least: a capture asked at 320 or 390 px is a wider page, cropped. Use the device metrics of the browser tool, or an `iframe` of the exact width, and confirm `innerWidth` before you report an overflow.
- A claim you could not check is `Not verified`, listed as such, never a finding. Without a render, the comparison is `Not verified: side by side with the approved screen`.

### Step 9: Write the findings, then relay

Write `docs/reviews/<YYYY-MM-DD>-<branch>-design.md` with the template below. Headings and prose go in the project's language; status, severity, and verdict values stay exactly as written (`Introduced`, `HIGH`, `Approve`…).

```markdown
# Design review, <branch>, <YYYY-MM-DD>

**Verdict**: <Approve | Block>

## Scope

| Field | Value |
| --- | --- |
| Target | <branch, uncommitted, pr 482, or the range> |
| Base | <BASE> at <short sha> |
| Head | <ref> at <short sha> |
| Commits | <n> committed, <n> files uncommitted |
| Interface files | <n> after exclusions |
| Excluded | <files and why> |
| Surfaces expanded | <names>; <n> further consumers not expanded |
| Rules | DESIGN.md <present / provisional / absent>, tier <tier>, platform <web / mobile / desktop> |

## Coverage

| Domain | Evidence inspected | Result |
| --- | --- | --- |
| <each domain of design-rules.md> | <files, components, states, checks> | <findings count, Clear, or Not reviewed: why> |

## Findings

| Severity | Domain | Status | Location | Before | After | Why |
| --- | --- | --- | --- | --- | --- | --- |

## Pre-existing

| Severity | Domain | Location | Issue |
| --- | --- | --- | --- |

## Verification

<each check, its exact command or steps, its result; then the Not verified list>
```

- `Clear` means inspected with nothing to report. A domain the change never reaches is `Not reviewed: no evidence in the change`, a statement of coverage, not a gap.
- No `Introduced` or `Regression` finding: replace the findings table with "No actionable interface findings in this change." No pre-existing finding: drop that section.
- **Verdict**: `Block` when any `HIGH` remains among `Introduced` and `Regression`, `Approve` otherwise; the `MEDIUM` and `LOW` findings stay in the table as work to do. `Approve` claims the coverage you reported, so never issue it on a domain you did not inspect, and never on an empty review.

Then relay:

```
## /check design <target> · <Approve | Block>

High (<count>) · fix before merge:
- <path:line · one line>
<count> medium, <count> low · <count> pre-existing · <N> interface files, <M> surfaces · Not verified: <count>. Full findings in docs/reviews/<date>-<branch>-design.md.
```

Zero `HIGH`: the verdict line and the tail only. Close with the next step: fix and re-run `/check design`, then `/check review` if its box remains in the scope. This mode ticks no scope box; it reports, it does not fix.
