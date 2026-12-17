# Step 5: The rounds, then step 6: `DESIGN.md`

## The rounds

The engineer has picked a direction, or a combination. Now it becomes theirs, through rounds on the same two key screens. Each round edits the chosen direction's files in place: the final round's files are the approved screens.

1. **Take the feedback as said.** "Less sober", "the blue of A with the type of C", "the projects feel cramped". When it is vague, ask what would show it is right, or point at two variants of the one element in question.
2. **Change only what the feedback touches.** A round that changes everything is a new direction, and the engineer did not ask for one. Keep a direction's principles unless the engineer drops one.
3. **Show variants when the engineer hesitates.** Two or three versions of the element in doubt (a color, a title size, a composition), each named by what it changes ("title at 96 px", "title at 128 px"), on the screen's comparison page (`picker.html`, step 4): full size, switched on the spot, never a whole new set.
4. **Render, measure and look again** before showing each round (step 4, parts 3 and 4).
5. **Log each round** in the record: what the engineer said, what changed, what was tried and dropped.

No new direction unless the engineer asks. No end decided by the agent: the rounds stop when the engineer says it is the one, in so many words. Ask after each round: "Is this the one, or another round?"

When the rounds pass five without converging, say so, and offer two ways out: back to the references with what the rounds taught, or a choice between the two last versions.

## What the rounds teach

A correction is taste said once. Written down, it holds for every later screen; left in the conversation, it is lost at the next session. After each round, read it for these five signals:

- a correction said ("too heavy", "not that blue");
- a file the engineer edited by hand, read in its diff;
- the same element nudged several rounds in a row ("smaller", "smaller still");
- a variant dropped, or a change taken back;
- a choice that is not obvious, confirmed ("yes, keep the hard shadow").

Each one becomes a rule in the record, under `## Règles apprises` (in the project's language):

- **At the level of a class of components**, never one instance and never the whole product: "the section titles never go under 64 px", not "this title is 72 px", not "big type everywhere".
- **With the engineer's words and the date**, quoted.
- **With its reason, never invented.** A reason the engineer gave is written as theirs. A reason you infer is marked *deduced*, and confirmed with one question at the end of the round ("I read it as: the titles must carry the page before the photo. Is that it?"). A deduced reason the engineer does not confirm stays out of `DESIGN.md`.
- **As a check when it can be one.** A rule a pattern in the code would catch (a forbidden value, a missing token) is marked as a check candidate: a check holds where a sentence is forgotten. Writing that check is its own lot.

This part follows the `learn-taste` skill of Emil Kowalski (MIT).

## `DESIGN.md`

Write it only once the engineer has said it is the one.

1. **From the template.** Maedow Flow's `DESIGN.md` template (`../../templates/DESIGN.md` from this skill's folder when installed with the plugin, else `https://maedow-flow.vercel.app/templates/DESIGN.md`). In a redesign, the current `DESIGN.md` is replaced, not merged: the old palette stays in git history and the record.
2. **The values in the YAML header**, taken from the final round's screens, not from the first plan: colors by role (`primary` is required; with a dark mode, the roles that change go in `colors.light` and `colors.dark`), typography, spacing, `rounded`, `motion`, the key components. Every text pair carries the ratio you measured. A motion token's `timingFunction` takes only `linear`, the `ease` keywords, `steps()` and `cubic-bezier()`: the lint refuses `linear()` with stops, so a spring is written as its closest `cubic-bezier()`, and the exact curve goes in the `Motion` prose.
3. **The prose**, in the project's language: `Overview` with the brief's words, the "must not look like" list and the kept references with what each gives; then each section of the template. Under `Do's and Don'ts`, every look default kept on purpose, with the engineer's reason: the next agent reads it as a decision, not a habit to extend. The confirmed rules of `## Règles apprises` go there too, each with its reason and, in an HTML comment, the engineer's words and the date.
4. **Not provisional.** Its `description` says what the product looks like, in one sentence; it never starts with `Provisional` or `Provisoire`.
5. **Check it.** Run the format lint the project's CI runs (step `Design` of `.github/workflows/ci.yml`; with Maedow Flow's kit, it lints `DESIGN.md` and then runs `node .github/scripts/design.mjs`) and fix every error. In a redesign, the color check will list the code's old values: those are the migration lot's work, not this one's (SKILL.md, Hand off). It does not read `docs/design/`, where the previews of the directions left aside, the references and the board show colors outside the palette by nature; a project whose `design.mjs` still lists them has an older copy, which `/flow controler` flags.
6. **The board, before the yes.** Nobody validates a design system by reading YAML. Render `docs/design/planche.html`, a self contained page built from the values of `DESIGN.md` alone:
   - each color role as a swatch, with the text color it carries written on it and the measured ratio;
   - the type scale, with the product's real words;
   - each component `DESIGN.md` lists, in its states side by side (rest, hover, focus, active, disabled, error, as they apply), drawn static;
   - each rule of `Do's and Don'ts` as a pair, the "do" next to the "don't";
   - one key screen rebuilt from the tokens alone, beside the approved one: a gap between them is a value `DESIGN.md` got wrong.

   Look at it (step 4, part 4), then open it in the engineer's browser. The board follows the design system page of the `shadcn` skill (MIT).
7. **The engineer validates the board and the file together.** A value that looks wrong on the board is fixed in `DESIGN.md`, then the board is rendered again. Ask for their yes before anything is committed.

## The gate

Set `Status: validated` in the record, with the date, the name of the chosen direction, and the folder of its approved screens (`Approved screens: docs/design/directions/<letter>-<slug>/`): `/develop` and `/check design` compare the built screens with them. Then hand off (SKILL.md).
