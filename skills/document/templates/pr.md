# PR Template

Produce a title and body. Always return both as text (the skill shows them in the chat). Touch `gh` only per **GH_ACTION**: `none` → chat only; `gh pr create --base BASE` → create the PR with this body, against that base; `gh pr edit` → update the existing PR's body. Never invent a different gh command.

## Title

One line, ≤ 72 chars: a sentence in the project's language saying what is now true, like a commit message (MF-017). Examples: `Les commandes refusent plus de dix requêtes par minute`, `Un paiement relancé n'est plus débité deux fois`. No tool mention, in the title or anywhere in the body, and no "generated with" line.

## Body structure

**The repo's own template comes first.** If `.github/pull_request_template.md` exists (the Maedow Flow kit installs one), fill its sections in its order instead of the structure below: it carries the proof the workflow asks for, and its "what could not be verified" section is never left out or emptied to look clean (MF-010). Otherwise use this structure:

```markdown
## What

<1 to 3 sentences: what this PR does, in plain terms.>

## Why

<The motivation. Link the spec if one governs this change, e.g. "Implements docs/specs/0007-rate-limiting.md". Reference the issue/ticket if known.>

## Changes

- <key change, grouped logically, not a raw commit dump>
- <key change>

## How to test / verify

- <the steps or commands a reviewer runs to confirm it works>
- <what they should observe>

## Risk & rollout

<Blast radius, migrations, feature flags, or rollback notes. Write "Low risk, no migrations, no flags." when that's true.>

## Notes for reviewers

<Anything that helps the review: a tricky decision, a deliberate tradeoff, an area wanting extra eyes. Omit if nothing.>
```

Rules:
- Group changes by intent, not by file or commit. A reviewer wants the story, not `git log`.
- Keep "What" skimmable. A busy reviewer reads it first.
- If review findings exist for this change, reference accepted residual risks under "Risk & rollout".
- Do not invent test steps. Derive them from the actual tests or the change's behaviour.
