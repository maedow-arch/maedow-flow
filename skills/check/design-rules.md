# Design rules (read by `/check design`)

What the design review holds a change to. The project's `DESIGN.md` comes first: where it sets a value, that value is the rule; where its `Do's and Don'ts` assumes a deviation from a benchmark below, the deviation stands and is not a finding. The benchmarks come from standards and platforms, not taste (Maedow Flow, page Design: https://maedow-flow.vercel.app/docs/design).

## Severity

- `HIGH`: blocks a task, misleads the user, hides content or a control, risks losing data, or repeats a failure across the product.
- `MEDIUM`: meaningfully harms comprehension, efficiency, adaptability, or consistency with `DESIGN.md`.
- `LOW`: isolated polish with limited effect on the task.

Within a severity, rank by reach: a fix in a token or a shared component that clears many places outranks the same symptom in one leaf.

## Escalation triggers

Once confirmed, each of these is `HIGH` on sight, never averaged down because the surface is minor:

- `DESIGN.md` absent, or still provisional, at `Alpha` or above, on a change that adds or changes a screen (MF-018).
- An interactive control with no accessible name.
- A keyboard reachable control with no visible focus indicator, or an outline removed without a replacement.
- A control or path reachable by pointer or touch only, or by hover only.
- Motion or auto-playing content that ignores the system's reduced motion setting.
- Content or a control clipped, overlapped, or unreachable at 320 px CSS width or 200 % zoom (web), or at the largest system text size (mobile).
- Body or control text whose contrast pair fails its ratio (4.5:1, or 3:1 for large text).
- State or meaning carried by color alone.
- A destructive action with no confirmation, no undo, and no distinct treatment.
- An error that names no way to recover, or that discards what the user typed.
- Truncated content with no way to reach the full value.
- A semantic color used against its role, such as the error color on an action that destroys nothing.
- A state change shown by motion alone, with nothing left behind when the animation does not run.

## Domains

Review in this order, so that a foundational failure is not hidden by polish. Each one is a row of the coverage table.

### Direction

- No color, size, spacing, radius, shadow, font, or duration written as a literal where `DESIGN.md` has a token for it. Colors are also refused by the kit's CI (`.github/scripts/design.mjs`); sizes, spacing, radii, and durations are the review's job. A literal backed by a `design-exception: <reason>` comment stands.
- Spacing on the `DESIGN.md` scale (multiples of 4); at most two font families; one shadow or none; the radii `Shapes` declares.
- Tokens used by their role (`--color-primary` for the main action, never because its hue fits).
- A feature that needs a value `DESIGN.md` lacks asks for it. Adding it inside the feature's diff is a finding (MF-018); the value belongs on its own branch.
- The components `DESIGN.md` lists under `Components` are reused, not rebuilt with drifting values.
- A screen approved at the Direction step (`Approved screens:` in `docs/design/direction.md`) keeps its layout, spacing and hierarchy when it is built, unless the engineer changed them since.

### Accessibility

- Web: everything works by keyboard, in a logical tab order, with no trap; focus always visible; targets at least 24 × 24 px CSS, 44 × 44 px for touch use; a link is an `<a>`, an action a `<button>`; images that carry meaning have alternative text, decorative ones are hidden from assistive technology; form fields have labels tied to them.
- Mobile: touch areas at least 44 × 44 pt (iOS) or 48 × 48 dp (Android); every control has an accessibility label and role; the system text size applies.
- Interface elements (field border, icon, focus indicator) reach 3:1 against what surrounds them.

### Layout

- Readable at 320 px CSS width without horizontal scrolling, at 200 % zoom without cut content; every breakpoint is one `DESIGN.md` declares.
- Lines of running text between 45 and 90 characters.
- A screen shows what serves now; the rest waits behind an action (Hick's law). A new screen that puts every option on the first view is a finding only when the spec says otherwise or the primary action gets lost.

### Writing

- Text follows `Voice & Content Strategy`: the address it chose (formal or informal), its length, the words it excludes.
- A new user facing string goes through the project's translation catalogue when there is one.
- An empty state says why it is empty and offers the action that fills it. An error says what happened, why when known, and what to do next.
- A label says what the control does (`Save changes`, not `OK`).

### Typography

- Body text between 15 and 25 px on screen, line height 120 to 145 %.
- Sizes and weights come from the named scale in `Typography`.
- Numbers that change in place (prices, counters, tables) use tabular figures when the font has them.

### Color

- Every text pair the change introduces or modifies reaches 4.5:1, or 3:1 for large text; give the computed ratio.
- With a dark mode (`colors.light` and `colors.dark`, or roles suffixed `-dark`), a new surface or role has its value in both modes, and `prefers-color-scheme` (web) or the system setting (mobile) is honored.

### States

See "Absent states" below. A new screen whose acceptance criteria name its states and whose code lacks one is `HIGH` when the missing state is the error state, `MEDIUM` otherwise.

### Motion

- Durations and curves come from the motion tokens of `DESIGN.md` (`state-change`, `surface-enter`, `surface-exit`).
- Motion shows what just changed, in answer to a gesture. An entrance on every section, an effect on every card's hover, or an animation on an action repeated many times a day is a finding (`LOW`, or `MEDIUM` when it slows the task).
- Reduced motion is honored: `prefers-reduced-motion` on the web, the system setting on mobile. Ignoring it is a trigger.

### Platform conventions

- Web: the browser's back button returns where the user was; the URL keeps the state worth sharing (filter, tab, page); hover is never the only way to an action or a piece of information.
- Mobile: the platform's back, tabs, long press, and modal sheet come before any custom component.
- A deviation the change makes from these conventions is a finding unless `Do's and Don'ts` assumes it.

## Absent states

What the stated intent owes and the diff may not deliver:

- A new screen or view: empty, loading (keeps the layout, a skeleton rather than a lone spinner, and says what is happening when the wait lasts), error, offline (says what still works), and narrow width.
- A new interactive component: hover (web), focus, active, disabled, loading, selected where it applies, and its accessible name.
- A new variant, size, or theme: applied to every state its siblings carry, and in both color modes.
- A control added to one surface but missing from the sibling surfaces that already carry its peers.
- A new user facing string missing from the translation catalogue.

## Removed signals

Read the `-` side of every hunk for these. Each one is a lead: report it as a `Regression` only when nothing in the change replaces it.

- Accessible names and roles: `aria-label`, `aria-labelledby`, `aria-describedby`, `alt`, `<label>` and `htmlFor`, `role`, `accessibilityLabel`, `accessibilityRole`.
- Focus: `:focus-visible` styles, `outline`, `ring` utilities, `tabIndex`, focus management after a dialog closes.
- Native semantics: a `<button>` or `<a>` replaced by a `div` or `span` with a click handler.
- Reduced motion: `prefers-reduced-motion` queries, `motion-reduce:` utilities, `useReducedMotion`, `AccessibilityInfo.isReduceMotionEnabled`.
- States: `disabled`, `aria-disabled`, `aria-busy`, `aria-invalid`, and the empty, loading, or error branches of a component.
- Safety: a confirmation step or an undo removed from a destructive action.
- Tokens: a token reference replaced by a literal value.
- Responsiveness: media queries, breakpoint utilities (`sm:`, `md:`), container queries, `numberOfLines` with a way to read the rest.
- Dark mode: `dark:` variants, entries of `colors.dark`, roles suffixed `-dark`.
- Content: a translation call replaced by a literal string, a `title` or tooltip that gave the full value of truncated text.
- Touch: minimum sizes or hit slop removed from a control.

## Prefer the cheaper fix

When more than one fix works, propose the earliest that does:

1. **Delete**: the animation on a frequent action, the separator space already carries, the ARIA a native element makes redundant.
2. **Use the platform**: the native element, control, or focus ring, instead of a custom rebuild.
3. **Reuse what the project has**: an existing token, spacing step, component, or motion curve.
4. **Correct the value**: the right token, ratio, or size, given exactly.
5. **Add**: a new attribute, state, or media query the platform cannot supply. A new token is never added here: the feature asks for it (Direction).
