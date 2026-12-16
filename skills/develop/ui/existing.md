# UI Source: existing

## DESIGN.md path: existing design system

Case 3: the project already has a design system. `DESIGN.md` (MF-018) is its source of truth: the YAML header holds the token values, the prose holds the direction (character, references, composition, `Do's and Don'ts`), and the project's styling/theme system declares those values for the code. Read both. Never invent a value; take colors, fonts, spacing, radii, shadows, and motion from those tokens, and any unspecified value from the nearest specified token. An older project may instead have a lowercase `design.md` written as art direction, with its values only in CSS: the styling/theme system is then authoritative for values, and migrating to `DESIGN.md` is its own lot, to suggest in the report.

**Build the new page WITHIN the system, at the bar.** A new page in an existing system is still a full professional product surface (the guide's bar, and `ui/implementation.md` Phase 0), never a bare form: as complete and considered as the pages already shipped, and visually consistent with them. Design first (compose the whole surface in the system's language), then integrate.

**Naming note:** in `DESIGN.md` the brand accent is `primary` (the format requires it); an older system may call it `accent`. Treat them identically.

### DS1: Read the direction and the tokens

Read `DESIGN.md` in full: the YAML tokens (dark mode values are the `colors.dark` group, or `-dark` suffixed roles in a file written before format 0.5.0; durations and easings are the `motion` tokens), then the prose, every rule in `Do's and Don'ts` included, with each look default it keeps on purpose. Then read how the styling/theme system declares those tokens, light and dark. Where the two disagree, `DESIGN.md` wins for new code; note the divergence in the report.

### DS2: Confirm token coverage

Detect the platform and its styling/theme and light/dark systems. If the page needs a token `DESIGN.md` does not have, do not add one during the feature: build with the nearest existing token, and list the missing one in the report for the engineer (a change to `DESIGN.md` is its own lot, on its own branch, and the kit's CI rejects a color outside its palette). Never a one off hardcoded value, never silently overwrite an existing token.

### DS3: Implement

Run the implementation phases (`ui/implementation.md`): Phase 0 composes the full surface in the existing system, Phases 1 to 5 integrate it, Phase 6 audits the build against the bar. `DESIGN.md` governs both the direction and the values; the styling system carries them into the code.

---
