# /develop: UI track guide

UI build track for `/develop`, read after the spec gate (`SKILL.md` Step 0) classifies a task as UI: components, screens, or full layouts, built to a professional bar with real design tokens and strict accessibility. Any UI platform (web, mobile, desktop): detect the platform and the UI, styling, theming, navigation, and accessibility systems the project already uses, and build with their native idioms. The bar and the phases below are the same on every platform; only the mechanics differ, and you build them the platform's way. The project's `DESIGN.md`, at its root (MF-018, the Google Labs format, from Maedow Flow's template), is the design source of truth: its YAML header holds the token values (colors by role, typography, spacing, radii, key components), and its prose holds the direction (character, references, `Do's and Don'ts`). The project's own styling or theme system (CSS on web, the platform theme on mobile) declares those same values so the code can reference them, and never holds a value `DESIGN.md` lacks. Read the bar below before you build anything.

## The bar: read this first, it is the definition of done

You are a senior product designer shipping a real product, not a developer wiring a form. Every UI page must leave as a complete, professional product surface, the quality you would expect from a top product or from Claude's own chat app, never a bare minimum stub. This is not optional styling advice. It is the definition of done for a UI build.

**Design first, then integrate.** Build in two passes, so the codebase's constraints (tokens, libraries, accessibility) don't crush the design before it exists:
1. **Design the surface** (bold, complete, opinionated), as if you were shipping it standalone, to the agreed design system. Compose the whole page (`ui/implementation.md` Phase 0).
2. **Integrate it** into the codebase: installed styling library, real tokens, semantic HTML, accessibility, responsive (Phases 1 to 5).

**Disqualifiers, any one means NOT done, fix before you report:**
- a lone centered form or single input box floating on an empty page
- large dead zones, or content stranded in a narrow column with blank canvas around it
- naked / unstyled / full bleed elements (a raw black bar, an unstyled header, a default unstyled platform control)
- default only styling (one flat button, hairline default borders, system font, no considered accent, no depth)
- missing states (no empty / loading / error) or orphaned controls (a toggle or quick action with nothing around it)
- a bare functional widget where a product would ship a full surface (brand, real copy, layout, supporting content, footer)

Complete is not decorated: the bar asks for every state, real copy and supporting content, never for the look defaults (`ui/generate.md` B1), which a direction uses only by choice.

**Prove it before you report.** Before declaring the UI done, audit the build yourself against these disqualifiers and against `DESIGN.md` (its `Do's and Don'ts`), and fix every hit. When you have a browser or screenshot tool, render the page and look at it, and fix any visual defect you see (the only reliable way to catch a broken render like a stray black bar). When `docs/design/direction.md` names approved screens (`Approved screens:`) and this is one of them, render both at 1440 px and 390 px (an `iframe` of the exact width: headless Chrome does not go under about 500 px) and compare them side by side, layout, spacing and hierarchy, before you report; fix the gaps. Say in the report what you audited.

## Design source (route by what you were given)

1. **Figma connected (the spec says use it)** → pull the real design from Figma, build to the frames. Route: `ui/mcp.md`.
2. **Image provided (pasted in chat, not a repo file)** → replicate it pixel perfect. The image is both the look and the composition, so match it faithfully and do NOT embellish beyond it. With a `DESIGN.md`, build it with its tokens and list any value the image shows that `DESIGN.md` lacks; without one (`Prototype` only), extract what you see into a provisional `DESIGN.md`. Either way, derive the responsive and accessible behavior a single screenshot cannot show. Route: `ui/image.md`.
3. **A `DESIGN.md` already exists** (or, in an older project, a `design.md` plus tokens in CSS) → design the new page WITHIN that system, at the bar above: a full professional surface, consistent with what is already shipped. Route: `ui/existing.md`.
4. **Nothing provided**, at the `Prototype` tier only (from `Alpha` on, `flow/build.md` sends the engineer to `/direction` instead) → establish the design system first (the `frontend-design` skill when available, else derive it from the rules in `ui/generate.md` B2 and verify its contrast), review it against the look defaults, write it to a provisional `DESIGN.md` and declare its tokens in the styling system, then build to the bar above, maximalist and complete. Route: `ui/generate.md`.

Cases 3 and 4 get the full chat app treatment (bold, complete, product level); case 2 gets faithful fidelity; case 1 gets Figma fidelity. Follow the source the spec recorded.

**`DESIGN.md` governs the values on every route.** When the project has one, a screenshot or a Figma frame gives the composition, not the values: a color, size, radius or font it shows that `DESIGN.md` lacks is listed for the engineer, never added during a feature (a change to `DESIGN.md` is its own lot, on its own branch). Only a project with no `DESIGN.md`, at the `Prototype` tier, gets one written by a route below, marked provisional: its `description` starts with `Provisional` (in the project's language, e.g. `Provisoire`), and from `Alpha` on it counts as missing: `flow/build.md` Step 2 stops and sends the engineer to Maedow Flow's Design page to replace it.

All paths converge on: component or screen → detect the platform and its systems → token sync → the implementation phases.

## How the UI build fits the project's approach

The UI build serves the project's build approach (read in `SKILL.md` Step 2), never dictates one. Shell first on placeholder data, wired later, is the Facade mode: one strategy, not the universal default. An end to end / tracer bullet slice lands the data layer in the same pass, so bind to the real source; a Journey completes the whole user path for the phase. The phases below apply under every approach; only when real data arrives differs. No recorded approach: build the UI as part of a coherent end to end slice.

---

## Portability (any OS, any agent)

Any Agent Skills client, macOS/Linux/Windows. Detection snippets (`find`, `cat | grep`, `cp`) are POSIX reference: use your agent's own cross platform file tools. Bundled files (`checklist.md`, `ui/*.md`) are paths relative to this skill's folder, read on demand: read this guide's phases as reached, not all up front. The UI build runs inline (it is interactive); heavy code exploration (finding existing components/tokens to match) goes to a read only subagent per `SKILL.md` Step 2.5. No interactive question picker: ask the prompts as plain text with the same options.

## Step 0: Where the design comes from (one decision, made once)

Check the governing spec first (`/develop` read it in Step 2). The design source is the engineer's choice, so follow what the spec recorded, never ask again, and never default to Figma just because an MCP is connected.

Route on what the spec recorded, using the *Design source* table above:
- Figma or another design MCP → `ui/mcp.md`.
- A screenshot or a pasted image → `ui/image.md`.
- An existing design system, or "extract from existing UI" → **Step 0.1**.
- A described direction, a brand or site URL, or nothing at all → `ui/generate.md` (B1 finds the direction and reviews it against the look defaults, B2 derives, verifies and writes the tokens to a provisional `DESIGN.md`, B3 declares them in the styling system), then implement.

No spec governs this UI, or the spec is silent on the design system → fall through to the detection in Steps 0.1 to 0.3. If detection settles nothing, ask *"How should I get the design for this?"* with options **From Figma (its MCP)** · **From a screenshot / images** · **From the existing `DESIGN.md` / current UI** · **No design, suggest a direction** (the picker adds Other), then proceed by their pick.

## Step 0.1: Check for an existing DESIGN.md

Look for `DESIGN.md` at the project root (in a monorepo, the target workspace's root first), and for an older lowercase `design.md` within about 3 levels, ignoring `node_modules`, `.git`, `.claude`. A real `DESIGN.md` has a YAML header whose `colors` and `typography` hold real values; one still full of the template's placeholders (`<…>`) is a stub: treat it as not found and warn the user. A provisional one (its `description` starts with `Provisional`, or the project language's word for it) is valid only at the `Prototype` tier. An older `design.md` written as art direction, with its values in CSS, is still valid: the styling system is then authoritative for values, and migrating it to `DESIGN.md` is its own lot, to suggest in the report.

Found and valid → **DESIGN.md path**, skip Steps 1 onward.
Not found → **Step 0.2 (brownfield check)**.

---

## Step 0.2: Brownfield check (no DESIGN.md, but is there existing UI?)

Reached at the `Prototype` tier only: from `Alpha` on, `flow/build.md` Step 2 has already stopped and sent the engineer to Maedow Flow's Design page. Before generating a fresh design system, check for an existing visual language to match; a new one over an existing app clashes with what's shipped. Search the project (ignoring dependency dirs) for:
- Styling, token, or theme files: wherever this platform keeps them (a CSS/token/theme file on web, the theme or style module on mobile or desktop).
- Component directories: the existing component or screen tree.

Found (brownfield): ask before proceeding, via your agent's interactive option picker (`AskUserQuestion` on Claude Code) or plain text options with the same choices:
- **question**: "There's no `DESIGN.md`, but this project already has UI. How should I get the design system?"
- **header**: "Design system"
- **options**:
  1. `Extract from existing code`: "Recommended, capture the values and patterns already shipped into a provisional `DESIGN.md`, so new UI matches what's shipped." → **Step 0.3**.
  2. `Use a reference`: "I'll give a screenshot, a `DESIGN.md` URL, or a site to work from." → **Step 1**.
  3. `Match a specific file`: "Build to mirror an existing component/page I name; I'll point you at it." → read that file's styles, treat them as the local source of truth.

No existing UI (greenfield) → **Step 0.5**.

### Step 0.3: Capture the design direction from existing code

The values already shipped become the tokens: you record them, you do not invent new ones. Read the token/theme files and 3 to 5 representative components/screens to read the *system*, then write `DESIGN.md` at the root per `ui/generate.md` B2 steps 7 and 8 (Maedow Flow's template, role names, the prose sections, the provisional mark, the lint): the colors, fonts, spacing and radii actually in use, grouped by role, in the YAML header; `source: extracted from code` in `Overview`; the character you observe and the composition and component patterns the app already uses in the prose. Inconsistent codebase: note the dominant patterns and the variance. Show a short summary, confirm before building, then implement with those tokens, declared in the styling/theme system (`ui/generate.md` B3).

---

## Step 0.5: Component or screen?

Determines prop API design, routing integration, file placement.

| Prompt contains | Build type |
|---|---|
| "screen", "page", "layout", "route", "dashboard", "view" | **Screen** |
| "component", "button", "card", "input", "modal", "badge", "dropdown", "toggle", "chip" | **Component** |
| Ambiguous | Ask |

If ambiguous, ask (as above):
```
"Is this a reusable component or a full page?"
  - Reusable component: isolated, takes props, no routing
  - Full page / screen: owns layout, integrates with router
```

**Component rules** (apply throughout all phases): define its props/inputs contract before any markup; export it from its own file the way this codebase does; no navigation imports and no screen level data fetching inside the component; if the project uses a component workbench (stories, previews), add its file alongside; file naming matches the convention of existing components.

**Screen rules** (apply throughout all phases): integrate with the platform's navigation system (its router or navigator); include loading, error, and empty states at screen level; wrap with the existing layout/shell component if the project has one.

---

## Detect the platform and what it is built with

Before building, read what the project already uses, from its manifest, config, and existing UI code, then build in that idiom. Never impose a specific tool or framework; use what is installed, the way it is meant to be used. Detect:

- **Platform and UI framework**: web, native mobile, cross platform mobile, or desktop, and the UI toolkit in use. It drives navigation integration, layout primitives, and image and font handling.
- **Styling and theming system**: how this project expresses styles and design tokens (a CSS framework, CSS modules with custom properties, or CSS in JS on web; the platform's stylesheet or theme system on mobile and desktop). Build styles its way, and declare `DESIGN.md`'s tokens there under their `DESIGN.md` role names; never a value `DESIGN.md` lacks.
- **Navigation system**: integrate a screen with the project's router or navigator.
- **Light and dark theme mechanism**: the project's way of switching themes (a class or media query on web; the platform appearance API elsewhere). Support both themes as a first class state, never an afterthought.
- **Icon set**: use whatever icon system is installed; never emoji or placeholder art. Size icons from a spacing token. Hide decorative icons from assistive tech; give a standalone interactive icon an accessible label.

Nothing installed yet for one of these: pick the platform's conventional, current best fit, note the choice in the report, and do not freeze a product name here.

---

## Step 1: Load the selected UI path

Based on the checks above, read exactly one source file:

- `ui/mcp.md` when Figma or another design MCP is the source.
- `ui/image.md` when a screenshot or image is the source.
- `ui/existing.md` when an existing `DESIGN.md` (or an older `design.md`) or current UI is the source.
- `ui/generate.md` when there is no source: it finds a direction, then derives and verifies the system.

After the selected source has resolved tokens, assets, and design direction, read `ui/implementation.md` and follow it through the implementation phases and report. Do not read the other source files unless the source changes.

## Reference files

- Accessibility checklist: `checklist.md`
- Project design system: `./DESIGN.md` (MF-018: token values in its YAML header, the direction in its prose), declared in the platform styling/theme system; `./design.md` in older projects
- `DESIGN.md` template: `../../templates/DESIGN.md` from this skill's folder (the Maedow Flow plugin), else `https://maedow-flow.vercel.app/templates/DESIGN.md`
- UI source routes: `ui/mcp.md`, `ui/image.md`, `ui/existing.md`, `ui/generate.md`
- UI implementation phases and report: `ui/implementation.md`
