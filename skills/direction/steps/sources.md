# Step 2: The sources

References come from sources the engineer has connected to the agent, not from whatever a web search turns up. A connected source returns real, shipped screens with their structure and often their styles; a web search returns galleries, mockups that never shipped, and articles about design. So this step connects sources first, and the web is the last resort.

## 1. Inventory what is already there (no question needed: it only reads)

- **Reference servers connected now.** An MCP server's tools appear in the session once it is connected: look for tools from the reference sources below (their names carry the source's name, such as `mobbin`, `refero`, `inspo`) and from design tools the engineer uses (Figma). Do not offer what is already connected; use it. **Connected is not usable**: a server's tools can be present while its account refuses every search (a paid plan the engineer does not have). Run one minimal search on each connected source before you count it; a source that refuses is listed as unusable, with its message word for word, and offered like a missing one.
- **Design skills installed.** The project's `.claude/skills/` and `.agents/skills/`, the plugins in use, and `npx skills list` (it reads, it installs nothing). A design skill (Anthropic's `frontend-design`, for example) gives craft rules for the directions; it never replaces the references.
- **Declined before.** The `Declined:` line of `AGENTS.md`'s `## Agent skills` section, and any earlier record in `docs/design/`. Never offer again what the engineer declined (the no nag rule).

## 2. The reference sources

These are the sources Maedow Flow's Design page names. What each gives:

| Source | What it shows | Serves | Access |
| :--- | :--- | :--- | :--- |
| Mobbin | screens and flows of shipped apps, web and mobile | the structure of a screen, the order of a flow, comparing products on one decision | MCP server, paid subscription |
| Refero | real screens and flows, and complete styles (type, colors, spacing, rules) | structure, and a style exportable as `DESIGN.md` | MCP server, paid subscription |
| Inspo | shipped sites and their screens, each site with a `DESIGN.md` already extracted | structure, and a style in `DESIGN.md` format | MCP server, free, no account, read only |
| Screenshots the engineer drops | whatever they point at | the same, slower | nothing to connect |

Access terms change: before you present them, check each vendor's current page (MF-013) and say what you read and when. Never present a price, a plan, or a command from memory.

## 3. Offer to connect what is missing

Present one panel through the agent's picker (`AskUserQuestion` on Claude Code), else plain text with the same options. Only missing sources appear. Mark exactly one recommended: a free source when one is missing, else the one that fits the brief's key screens.

The picker shows four options at most. `Use what is connected` appears only when a usable source is connected. When more than four options remain (two missing sources, say), the second source takes the place of the web search option, and the question adds that the web stays possible, as a last resort, through the picker's free text.

- **question**: "Connect a reference source before we look for references?"
- **header**: "Sources"
- **options** (adapt to what is missing; the picker adds its own free text option):
  1. `Connect <source>` (recommended): "<what it gives, from the table>. I'll read its docs and what it can do, then give you the command to run."
  2. `I'll drop screenshots`: "Paste or drop screens you like; I'll work from those."
  3. `Search the web instead`: "Last resort: I'll look for shipped products online, and tell you where each comes from."
  4. `Use what is connected`: "Go on with the sources already here."

**Act on the pick:**

- **`Connect <source>`**: read the vendor's current setup docs (spawn the read only `researcher` subagent on the cheapest model to fetch them; Claude Code: the `maedow-flow:researcher` type). From them, show the engineer what the server can do with their account (read only or not, what it can reach), then hand over the vendor's own command or settings step, for them to run. Connecting usually needs a new session: set `Status: sources (waiting for <source>)` in the record, tell them to restart and run `/direction resume`. On resume, check that the source's tools are now present and answer a minimal search; if not, say so and offer the panel again.
- **`I'll drop screenshots`**: ask for three to five, and for each, one line on what they like in it. Go on to step 3 with those.
- **`Search the web instead`**: spawn the `researcher` subagent with the brief and the key screens, and ask it for shipped products only (their live site or a store page, never a gallery of mockups), each with its URL. Say in the record that the references came from the web.
- **`Use what is connected`**: go on.

<!-- TOOL-CONSENT:START (identical in /architect, /audit, /sync and /direction; edit all or none) -->
**Asking is mandatory. Searching is not.** Nothing is searched, fetched, installed, or spawned for Agent Skill and MCP discovery until the engineer has picked. Offer four choices: find them for me, I will name the ones I want, no and record the decline, or not now. Only the first may run a search command. Never silently skip the offer, and never run a search before the engineer agrees to one.
<!-- TOOL-CONSENT:END -->

## 4. Design skills, if none is installed

Ask once whether to look for an Agent Skill that helps craft the directions ("Want me to look for a design skill to sharpen the directions?", header "Design skill"), with the four choices above. On `find them for me`, spawn the `researcher` subagent to run `npx skills find` for the design terms of the brief (`frontend design`, `ui design`, the stack's UI kit) and return only the credible candidates, minus installed and declined.

<!-- TOOL-INSTALL:START (identical in /architect, /audit, /sync and /direction; edit all or none) -->
**Read before you offer, pin what you offer, and let the engineer install it (MF-019).** A third party skill runs with the engineer's rights: the tools its `allowed-tools` lists run without a prompt, its `!` lines run as it loads, and its hooks stay on until they leave the conversation. So for each candidate skill, before the offer panel (on `I'll name the ones I want`, before you hand over its command):

1. **Pin it.** Take the commit it would install from (on GitHub, `git ls-remote https://github.com/<owner>/<repo> HEAD`) and read the skill at that commit, never at a moving branch: its raw files, such as `https://raw.githubusercontent.com/<owner>/<repo>/<commit>/<path>`.
2. **Read it.** Its `SKILL.md` frontmatter (`allowed-tools`, `hooks`) and body (lines and blocks that start with `!`), every file it cites, and its whole `scripts/` folder. Flag a bare `Bash` or a wide scope such as `Bash(curl *)`, a `!` command that writes or fetches, any hook, and any download then run pattern: `curl` or `wget` piped into a shell, `base64` fed to `eval`, a password protected archive, "install this prerequisite first".
3. **Show it.** In the offer panel, each candidate carries its source `<owner>/<repo>`, the pinned commit, and what you flagged, or "nothing flagged in what I read", which is not a guarantee.

Never install a skill yourself. For each skill picked, give the engineer the pinned command to run in their own terminal: `npx skills add <owner>/<repo>#<commit>`. Without `-y` the CLI shows its own risk assessment and asks before it installs, and that answer is theirs. Never add `-y`, `--yes`, `--all`, or `-g`. An MCP server goes the same way: the engineer connects it with the command from the vendor's own docs, never one recalled from a package name.
<!-- TOOL-INSTALL:END -->

## The gate

Add to the record:

```markdown
## Sources

- Branchées : …
- Refusées : … (to carry into the `Declined:` line of `AGENTS.md`, which `/sync` writes)
- Autres : captures déposées, ou recherche web
```

Move on when the sources are settled, then set `Status: references`.
