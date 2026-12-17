# Step 5: The rounds, then step 6: `DESIGN.md`

## The rounds

The engineer has picked a direction, or a combination. Now it becomes theirs, through rounds on the same two key screens.

1. **Take the feedback as said.** "Less sober", "the blue of A with the type of C", "the projects feel cramped". When it is vague, ask what would show it is right, or point at two variants of the one element in question.
2. **Change only what the feedback touches.** A round that changes everything is a new direction, and the engineer did not ask for one. Keep a direction's principles unless the engineer drops one.
3. **Show variants when the engineer hesitates.** Two or three versions of the element in doubt (a color, a title size, a composition), side by side on the same screen, never a whole new set.
4. **Render, measure and look again** before showing each round (step 4, parts 3 and 4).
5. **Log each round** in the record: what the engineer said, what changed, what was tried and dropped.

No new direction unless the engineer asks. No end decided by the agent: the rounds stop when the engineer says it is the one, in so many words. Ask after each round: "Is this the one, or another round?"

When the rounds pass five without converging, say so, and offer two ways out: back to the references with what the rounds taught, or a choice between the two last versions.

## `DESIGN.md`

Write it only once the engineer has said it is the one.

1. **From the template.** Maedow Flow's `DESIGN.md` template (`../../templates/DESIGN.md` from this skill's folder when installed with the plugin, else `https://maedow-flow.vercel.app/templates/DESIGN.md`). In a redesign, the current `DESIGN.md` is replaced, not merged: the old palette stays in git history and the record.
2. **The values in the YAML header**, taken from the final round's screens, not from the first plan: colors by role (`primary` is required; with a dark mode, the roles that change go in `colors.light` and `colors.dark`), typography, spacing, `rounded`, `motion`, the key components. Every text pair carries the ratio you measured.
3. **The prose**, in the project's language: `Overview` with the brief's words, the "must not look like" list and the kept references with what each gives; then each section of the template. Under `Do's and Don'ts`, every look default kept on purpose, with the engineer's reason: the next agent reads it as a decision, not a habit to extend.
4. **Not provisional.** Its `description` says what the product looks like, in one sentence; it never starts with `Provisional` or `Provisoire`.
5. **Check it.** Run the format lint the project's CI runs (step `Design` of `.github/workflows/ci.yml`; with Maedow Flow's kit, it lints `DESIGN.md` and then runs `node .github/scripts/design.mjs`) and fix every error. In a redesign, the color check will list the code's old values: those are the migration lot's work, not this one's (SKILL.md, Hand off).
6. **The engineer validates the file.** Show it, and ask for their yes before anything is committed.

## The gate

Set `Status: validated` in the record, with the date and the name of the chosen direction, then hand off (SKILL.md).
