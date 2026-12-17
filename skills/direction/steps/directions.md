# Step 4: The directions

Two or three directions, never one: with a single proposal, the engineer validates by default instead of choosing. Each is born from the kept references and the brief, and each is shown on the product's two key screens, rendered, before anyone judges it.

## 1. Plan each direction before any screen

Write a short plan per direction, in the record:

- **Its name**, a few words the engineer can say back ("full blue", "bold type").
- **Its references**: which kept references it draws on, and what it takes from each.
- **Colors**: four to six, named by role (background, surface, text, text muted, accent, on accent), in hex.
- **Type**: the typefaces and what each carries (display, text, numbers). Real families, available to the stack. A typeface seen on a reference is often paid, and the name a source gives may be wrong: read its licence on the foundry's own page before you propose it (MF-013), and render the previews with a free family of close design (Google Fonts, Fontshare), saying which and why. A paid face stays possible when the engineer picks it.
- **Layout**: one sentence and an ASCII sketch of the first key screen.
- **Two or three principles**: what this direction always does, and never does.
- **The look defaults**: which it avoids, which it keeps on purpose and why.

## 2. Review each plan against the look defaults

Left free, agent made design clusters today around five looks, whatever the subject (Maedow Flow's Design page, after Anthropic's Frontend Design skill):

<!-- LOOK-DEFAULTS:START (identical in /develop and /direction; edit both or neither) -->
1. a warm cream canvas, a high contrast serif display, a terracotta accent (near `#D97757`, Claude's own accent);
2. a near black canvas with a single acid green or vermilion accent;
3. the broadsheet: hairline rules, zero radius, dense newspaper columns;
4. the SaaS card kit: identical cards, one radius on everything, the same soft grey shadow under each, gradient washes as decoration;
5. template chrome: a tracked all caps eyebrow over every heading, meta strings joined by middle dots, labels built on a spaced em dash, a tinted near black (`#0B0B0B`, `#111`) standing in for black, a monospace face for small labels, an arrow appended to link and button text.
<!-- LOOK-DEFAULTS:END -->

None is wrong when the brief asks for it; what you refuse is spending a freedom the brief left on one of them. A look the engineer put on the "must not look like" list is out, entirely. Then the harder test: would you have proposed this plan for any similar product? If so, it comes from habit, not from the brief: revise it until it could only belong to this one, and say what you changed.

The directions must also differ from each other in kind, not in shade: two palettes on the same layout are one direction. Vary at least two of color, type and composition between any two.

## 3. Render each on the two key screens

- **Real content.** The product's own words, names, numbers and items, read from the code, its content defaults or its CMS fallback, never lorem ipsum and never invented stats. A missing fact becomes a visible placeholder (`[prix]`).
- **One self contained HTML file per screen**, in `docs/design/directions/<letter>-<slug>/<screen>.html`: inline CSS, the typefaces from their public host (the product self hosts them later), no build step, nothing from the product's code. These are sketches to judge, not code to ship.
- **Responsive and accessible as drawn.** The screen holds from 390 px to 1440 px wide; links are links and buttons are buttons; motion stops under `prefers-reduced-motion: reduce`.
- **Measure every text color** against every surface it sits on (WCAG ratio; 4.5:1 for text, 3:1 for large text and for controls). A pair that fails is fixed before showing, never shown with a note.
- **One comparison page per key screen**, `docs/design/directions/<screen>.html`, copied from `picker.html` in this skill's folder: every direction on that screen, full size, one at a time, switched by a pill at the bottom (keys 1 to N, the arrows, `?v=2` in the address). Fill its list with each direction's name and file. Comparing at full size, switching on the spot, shows what separate tabs hide. The idea follows the variant picker of Emil Kowalski's `prototype` skill (MIT).

## 4. Look at them before the engineer does

When the session can render a page (Playwright MCP, Chrome DevTools MCP, a headless browser, the host's preview), take each screen at 1440 px and 390 px wide and look at it: text cut off or overflowing, overlaps, bad line breaks, empty areas, fonts that did not load. Fix what is wrong, then look again. When nothing can render, say plainly that the previews were not looked at, and ask the engineer to report what breaks.

**Check the width you really got.** Headless Chrome keeps its window at about 500 px at least: a screenshot asked at 390 px is then a wider page, cropped, and shows overflows that do not exist. Render the narrow width through the device metrics of your browser tool, or inside a 390 px wide `iframe`, and confirm `innerWidth` before you trust the picture.

## 5. Show them

Open each comparison page in the engineer's browser (`start` on Windows, `open` on macOS, `xdg-open` on Linux, or the host's preview), say which keys switch, and wait until they say they see it.

For each direction: its name, the line of reasoning that ties it to the brief, the plan in short, then **when it wins** (the brief, the audience or the use it serves best) and **what it costs** (what it gives up, what it makes harder). **No favorite**: no ranking, no "I would take B". The engineer chooses on what each direction does, not on the agent's preference. Then ask, through the picker:

- **question**: "Which direction do we take further?"
- **header**: "Direction"
- **options**: one per direction, plus `Combine two` ("say what you take from each") and `None of these` ("back to the references, with what was missing").

## The gate

An answer that reads two ways (a name that mixes two directions, a word that fits several) is asked back in one short question before anything is rendered: rendering the wrong one costs a round and the engineer's patience. The pick, in the engineer's words, goes into the record (`## Choix`), with what they said about the others: what they rejected guides the rounds. `None of these` sends back to step 3 with that feedback, not to new directions from the same references. Then set `Status: rounds`.
