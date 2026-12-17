# UI Source: generated

## Path B: No source, establish the system, then build (design first)

This is case 4 from the guide: nothing was provided, so you establish the design system, then build to the bar. Design first, integrate second.

**`Prototype` tier only.** From `Alpha` on, a project with no validated `DESIGN.md` never reaches this route: `flow/build.md` stops and sends the engineer to `/direction`, the Direction step of Maedow Flow's Design page (two or three directions, each reviewed against the look defaults; the engineer picks; then `DESIGN.md`). What this route writes is a provisional `DESIGN.md`, to keep a prototype's screens consistent, not a decision.

**Prefer a proven design skill when one is available** (Anthropic's `frontend-design` on Claude Code, Codex's frontend skill, or a design MCP): it sets the visual direction with the same craft that makes the chat app's output good. With none available, derive the system from B2. Either way the token values land in `DESIGN.md`'s YAML header, the source of truth, and are declared in the project's styling/theme system; the direction lands in its prose.

There are no bundled brand templates. You do not copy a design system, you derive one and prove it holds up.

### B1: Find the direction (a reference if one exists, else a mood)

Ask for a reference first; a real one beats anything you invent, and engineers often have one in mind without offering it. Use the agent's picker (`AskUserQuestion` on Claude Code), else plain text with the same options (the picker adds its own free text option; add one yourself in the fallback).

```
"Anything to steer the design?"   (header: "Direction")
  - A site or brand URL       "I'll read it and pull the real colors and type"
  - A DESIGN.md URL           "I'll fetch it, validate it, and adopt it"
  - Describe a style          "Tell me the feel and I'll derive the system"
  - Nothing, suggest one      "I'll pick a direction and derive it"   (recommended)
```

- **A screenshot or Figma after all?** Stop and route back through the guide's Step 0 (`ui/image.md` or `ui/mcp.md`). Replicating a real reference beats deriving one.
- **A site or brand URL** → fetch it (no web capability on the main thread: spawn the read only `researcher` subagent on the cheapest model; Claude Code: the `maedow-flow:researcher` type). Read its CSS custom properties and computed styles, not a screenshot of it. Take the accent, the neutral ladder, the fonts, the radius. Then run the B2 checks on what you took: real sites often fail contrast, and you fix it rather than copy the failure.
- **A DESIGN.md URL** (Refero and Inspo export one per style or per site) → fetch, validate it has colors and typography, adopt it as the starting point of the provisional `DESIGN.md`, then run the B2 checks.
- **Describe a style** → their words plus the aesthetic guide below, into B2.
- **Nothing** → ask the mood, then derive.

```
"What mood should this UI have?"   (header: "Mood")
  - Dark & focused        "near black canvas, precise, technical, low chrome"
  - Light & professional  "white or off white canvas, calm, trustworthy"
  - Bold & editorial      "strong personality, high contrast, large type"
  - Custom                "describe it and I'll derive from that"
```

The mood sets four things only: canvas polarity, accent saturation, type personality, density. You derive everything else in B2.

**Then plan, and review the plan against the look defaults.** Before any value is final, write a compact plan: 4 to 6 colors named by role, in hex; the typefaces and what each carries; a layout concept (one sentence and an ASCII sketch); two or three principles. Then review it against the five looks that AI generated design clusters around today (Maedow Flow's Design page, after Anthropic's Frontend Design skill):

<!-- LOOK-DEFAULTS:START (identical in /develop and /direction; edit both or neither) -->
1. a warm cream canvas, a high contrast serif display, a terracotta accent (near `#D97757`, Claude's own accent);
2. a near black canvas with a single acid green or vermilion accent;
3. the broadsheet: hairline rules, zero radius, dense newspaper columns;
4. the SaaS card kit: identical cards, one radius on everything, the same soft grey shadow under each, gradient washes as decoration;
5. template chrome: a tracked all caps eyebrow over every heading, meta strings joined by middle dots, labels built on a spaced em dash, a tinted near black (`#0B0B0B`, `#111`) standing in for black, a monospace face for small labels, an arrow appended to link and button text.
<!-- LOOK-DEFAULTS:END -->

None is wrong when the brief asks for it; what you refuse is spending a freedom the brief left on one of them. Revise any part of the plan you would have proposed for any similar project, and say what you changed. Each look you keep on purpose goes, with its reason, under `Do's and Don'ts` in `DESIGN.md` (step 8).

### B2: Derive the tokens, do not recall them

Never emit a palette from memory. Derive it, then verify it, then write it. State the values in chat as you go so the engineer can push back before you touch CSS.

**1. Accent** (`primary` in `DESIGN.md`). Choose ONE accent hue that fits the direction. Name the exact hex. A second accent is a decision, not a default; a system with one accent and a good neutral ladder looks more designed than one with three.

**2. Neutrals.** Build one lightness ladder for the whole system, from background to text. Six steps, each a clear visual step from the last, all sharing a slight hue tint from the accent so the greys feel intentional rather than default:

| Token | Role | Light mode | Dark mode |
|---|---|---|---|
| `background` | page background | lightest | darkest |
| `surface` | card, panel, raised area | one step in | one step up |
| `border` | hairline, divider | subtle against surface | subtle against surface |
| `text-muted` | captions, placeholders | mid | mid |
| `text-secondary` | secondary text | dark | light |
| `text` | primary text, headings | darkest | lightest |

Then the semantic pair `success` and `error`, and `on-primary` for text sitting on the accent.

**3. Verify contrast before you write a single line of CSS.** This is the step that separates a derived system from a guessed one. Compute the WCAG ratio for each pair and state it:

- `text-secondary` on `background`: **4.5:1 minimum**
- `text` on `background`: 4.5:1 minimum (it will pass easily; check anyway)
- `text-muted` on `background`: 4.5:1 if it carries meaning, 3:1 if purely decorative
- `on-primary` on `primary`: **4.5:1 minimum**. This is the one that usually fails.
- `border` against `surface`: **3:1** when the border is the only thing marking a control (an input, a button outline, a focus ring). A purely decorative divider may go lower.
- Large text (24px, or 19px bold) and icons: 3:1

Check **light and dark separately**. A ladder that passes in light frequently fails inverted. Any pair that fails: adjust that step's lightness and recompute. Do not ship a failing pair with a note; fix it. Report the final ratios in the build report.

**4. Type.** One sans for the whole system unless the direction demands a display face; then two, never three. Use a modular scale rather than picked numbers, so the sizes relate to each other:

- Base 16px. Ratio 1.200 (minor third) for product UI, 1.250 for marketing, 1.333 for editorial.
- Line height 1.5 for body, 1.2 for display sizes. Tighter as size grows, never the reverse.
- Weights: three at most (regular, medium, bold). Letter spacing negative only above about 32px.

**5. Space.** A 4px base unit, an 8px rhythm. Every gap, pad, and margin is a multiple. Section spacing is its own larger step, not a random number.

**6. Radius and motion.** Three steps each, no more. Radius: small (inputs, buttons), medium (cards), full (pills, avatars). Motion: named by what moves, not by speed, as the format recommends: `state-change` (about 100ms, a control reacting), `surface-enter` (about 250ms, decelerating), `surface-exit` (about 150ms, accelerating), each with its easing. Zero radius and zero motion are valid choices for a brutalist direction; say so deliberately.

**7. Write the values into `DESIGN.md`'s YAML header**, the single source of truth, at the project root, from Maedow Flow's template (`../../templates/DESIGN.md` from this skill's folder, else `https://maedow-flow.vercel.app/templates/DESIGN.md`). Colors keep the role names above (`primary` is required by the format); with a dark mode, the roles that change with the mode (background, surface, text, border) go in two groups, `colors.light` and `colors.dark`, as the format recommends, while the others stay at the top of `colors`. Typography, spacing (`spacing`), radii (`rounded`), motion (`motion`: `duration`, `delay`, `timingFunction`) and the key components follow the template. Shadows have no token in the format: they go in the prose of `Elevation & Depth`.

**8. Write the prose** in the template's sections, in the project's language, with real, specific direction and no placeholder left: `Overview` (the brief's words, what it must not look like, the references kept, and the source: derived, a URL, or `frontend-design`), `Colors` (with the contrast ratios you verified, light and dark), `Typography`, `Layout` (breakpoints included), `Elevation & Depth`, `Shapes`, `Motion & Micro-interaction`, `Voice & Content Strategy`, `Components`, `Do's and Don'ts` (each look default kept on purpose, with its reason). Mark the file provisional: its `description` starts with `Provisional` (in the project's language, e.g. `Provisoire : direction de prototype, à remplacer à l'étape Direction avant Alpha.`). Then run `npx --yes @google/design.md@0.5.0 lint DESIGN.md` (the version the kit's CI pins; on Windows, `npx --yes -p @google/design.md@0.5.0 designmd lint DESIGN.md`, so the system does not open the file instead) and fix every error.

**Aesthetic guide** (a described style seeds the direction; you still derive and verify the values):
- **Cyberpunk**: near black canvas, neon cyan or magenta accent, 0 to 2px radius, mono font, dense spacing, fast motion (80ms), harsh easing
- **Brutalist**: pure black and white, 0px radius, thick borders, oversized type, zero motion
- **Glassmorphism**: frosted canvas, translucent surfaces, 16 to 24px radius, slow transitions (200 to 400ms), gentle spring
- **Notion style**: off white canvas, a serif display with a sans UI, 3px radius, generous `line-height`, fast subtle motion (100ms)
- **Apple consumer**: white canvas, system font stack, 10 to 20px radius, spring motion (200 to 350ms)
- **Named brand**: use that brand's documented colors and fonts, then verify contrast as above; substitute proprietary fonts (see font installation)

### B3: Declare the tokens in the styling system

Declare `DESIGN.md`'s values in the project's styling/theme system, under their `DESIGN.md` role names, however this platform expresses tokens (CSS custom properties in a stylesheet on web, e.g. `--color-primary`; the theme or token object elsewhere). Nothing here that `DESIGN.md` lacks (shadows come from its prose, since the format has no token for them): the kit's CI rejects a color outside its palette. Define:
- All colours (light theme): background, surface, text, text-secondary, text-muted, primary, on-primary, border, success, error
- Icon sizes: small, medium, large
- Typography: the type family, a size scale, a weight scale
- Spacing: the scale from the smallest step to the section step
- Radius: the steps from small to full
- Motion: the `motion` tokens, each with its duration, delay and easing

Provide the dark theme through the platform's light/dark mechanism, from the `colors.dark` group of `DESIGN.md` (a file written before format 0.5.0 may instead suffix its dark roles with `-dark`: read them the same way); only override the tokens that differ in dark mode. If the styling system has its own theme config (e.g. a utility framework's config), wire the token values through it so dark mode follows automatically.

---
