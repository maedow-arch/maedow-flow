# UI Source: MCP

## Figma or design MCP source

Use this route when the spec or direct user answer says to pull the design from Figma or another connected design MCP.

The project has a `DESIGN.md`: the frames give the composition, `DESIGN.md` the values. Compare the frames' colors, type, spacing and radii to its tokens and list every mismatch; build with the tokens, and never edit `DESIGN.md` during a feature (a change to it is its own lot, on its own branch).

No `DESIGN.md` yet (`Prototype` only): pull the real design into a provisional `DESIGN.md`, per `ui/generate.md` B2 steps 7 and 8: colors by role, typography, spacing, radii and the key components in the YAML header, with real values from the design source, not invented approximations; the file, the named frames and any asset references in `Overview`. Then declare the tokens in the styling system (`ui/generate.md` B3).

No MCP connected: say so, ask the engineer to connect it or pick another source. Do not silently switch to generated design.

Then show a short summary, confirm the key tokens and the source, and continue to `ui/implementation.md`. Record which file and frames were used in the report.
