# UI Source: image

## Step 1: Image vs no image

**Image attached** → **Path A**.
**No image** → **Path B**.

---

## Path A: Pixel-perfect from image

The image was provided in chat (not a repo file); use the one in the conversation. Replicate it faithfully: the image is both the look and the composition, so match it, and do NOT embellish beyond it. The maximalist mandate is for the no-source path; here, fidelity to the reference governs. Take the values from `DESIGN.md` when the project has one, and list every value the image shows that it lacks (A3); without one (`Prototype` only), tokenize what you see into a provisional `DESIGN.md` (A2). Either way, derive the responsive and accessible behavior a single screenshot cannot show (Phases 3 and 5). If the reference itself is a minimal screen, replicate it as given and note in the report that it is minimal.

### A0: Multiple images?

If more than one image, identify what each represents before analysis:
- **Same UI at different widths** → responsive breakpoints: extract layout changes per width, feed Phase 3
- **Same UI in different states** → default/hover/active/error: extract the visual diff per state, feed Phase 4
- **One light + one dark** → the color roles from the light image, the roles that change with the mode go in `colors.light` and `colors.dark`, from each image

Then run A1 on the primary (default/light) image.

### A1: Extract tokens from the image

Extract exactly what is visible, never fabricate values.
- **Colors**: background, surface(s), text, text-secondary, text-muted, primary (the accent) and its pressed shade, border, semantic colors; exact hex, not approximations
- **Typography**: family name if recognizable, size scale anchored to body = 16px, weights, line-heights, letter-spacing
- **Spacing**: 4px base unit; pad, gap, section rhythm, max-width
- **Geometry**: radius per element type, border widths, shadows (`x y blur spread color/opacity`), gradients, backdrop blur
- **Motion**: infer from context; micro-interactions (~100ms), standard (~200ms), reveals (~350ms), easing character
- **Mode**: light or dark, contrast level, sharpness

### A2: Tokens to a provisional DESIGN.md (no DESIGN.md yet)

Write the extracted values into `DESIGN.md`'s YAML header, the single source of truth, per `ui/generate.md` B2 steps 7 and 8: the template, the role names (`primary` for the accent), the `light` and `dark` color groups if the design has or implies a dark mode, the `motion` tokens, the prose sections, the provisional mark, the lint. Record `source: image` in `Overview`. Then declare the tokens in the styling/theme system (`ui/generate.md` B3).

### A3: Conflict check

The project has a `DESIGN.md`: every value the image shows that `DESIGN.md` lacks is a conflict, never added during a feature (a change to `DESIGN.md` is its own lot, on its own branch). List them, build with the nearest tokens, and say so in the report. No `DESIGN.md` but existing token files: conflicts between their values and the image → stop and list them before writing. Offer: `update` / `extend` / `skip`.

---
