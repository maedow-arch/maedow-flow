# Tool skills & MCP sweep (offer matching Agent Skills and MCP servers)

Read this from the greenfield mode (after scaffold) and the whole-repo mode, once the real stack is known (greenfield: from the scaffolded manifests read in Step 1; brownfield: from the repo scan). `/architect` offers when a tool is chosen; this covers whatever is already installed.

## Step 1: Ask first (the consent gate)

<!-- TOOL-CONSENT:START (identical in /architect, /audit, /sync and /direction; edit all or none) -->
**Asking is mandatory. Searching is not.** Nothing is searched, fetched, installed, or spawned for Agent Skill and MCP discovery until the engineer has picked. Offer four choices: find them for me, I will name the ones I want, no and record the decline, or not now. Only the first may run a search command. Never silently skip the offer, and never run a search before the engineer agrees to one.
<!-- TOOL-CONSENT:END -->

Say in your own words why it is worth doing: an Agent Skill teaches the agent a tool's real conventions so the build follows them, and an MCP server gives live access to the real system rather than assumptions. Then ask (capability first: `AskUserQuestion` on Claude Code, else the same options as plain text; exactly one recommended; the picker adds its own free text option):

- **question**: "Want me to find Agent Skills and MCP servers for this project's stack?"
- **header**: "Agent skills"
- **options**:
  1. `Yes, find them for me` (recommended): "I'll search the registry for what this project already uses, then show you what I find. Nothing installs without your pick."
  2. `I'll name the ones I want`: "Tell me which skills or servers, and I'll add exactly those. No searching."
  3. `No, skip it`: "Build without them. I'll record the decline so nothing offers them again."
  4. `Not now, later`: "I'll note the candidates in the report so you can add them when you want."

Act on the pick. `Yes` → Step 2, then Step 3. `I'll name the ones I want` → no search: take the list, confirm each with `npx skills add <owner>/<repo> --list` where practical, pin, read and hand over each per Step 3, record per Step 4. `No, skip it` → run nothing, record the decline per Step 4. `Not now, later` → run nothing, name the candidate tools in the report.

## Step 2: Discover (only after `Yes, find them for me`)

- Build a `TOOL_DISCOVERY_SET` first, covering every layer the project really uses: runtime, framework, router, styling or UI kit, database, ORM, auth, payments, email, storage, search, queues, AI or vector DB, testing, observability, hosting. Include package names and common aliases from the manifests. Do not stop after the first technology.
- **Run it in the background, keep working.** Hand the set to a read only discovery subagent and do NOT wait on it. Set its model explicitly to a fast, low cost tier, never the session model (Claude Code: the `maedow-flow:researcher` type, which pins the model and carries the registry CLI plus web tools). It pins and reads each skill per Step 3, and returns ONLY the compact candidate list, grouped by technology, minus installed and declined, each skill with its pinned commit and what its reading flagged. Greenfield: start it right after the consent pick so searches overlap the standards questions; collect the result just before the offer. Fallbacks: no background support → same subagent, blocking; no subagent → search inline; no search capability → skip and note in the report. The offer panel stays on the main thread, since a subagent cannot prompt the engineer.
- For each item not already covered by an installed skill or connected MCP (`npx skills list`, your connector list) or recorded as declined in `AGENTS.md`: detect Agent Skills with `npx skills find <tool-or-package>`; if weak, retry aliases from package or org names; collect every credible candidate and confirm with `npx skills add <owner>/<repo> --list` when practical. Detect MCP servers from the connector list first, else search `"<tool>" "MCP server"`. Never hardcode a list of which tools have skills or servers.
- Keep discovery capped and cacheable: the discovery subagent does the searches (not one subagent per tool). Max 5 web searches and 8 fetched pages total, official registry and docs first. Reuse `docs/.agent-cache/tool-discovery/<slug>.md` if under 30 days old, after filtering installed and declined items.

## Step 3: Read what you found, offer it, then hand over what is picked

<!-- TOOL-INSTALL:START (identical in /architect, /audit, /sync and /direction; edit all or none) -->
**Read before you offer, pin what you offer, and let the engineer install it (MF-019).** A third party skill runs with the engineer's rights: the tools its `allowed-tools` lists run without a prompt, its `!` lines run as it loads, and its hooks stay on until they leave the conversation. So for each candidate skill, before the offer panel (on `I'll name the ones I want`, before you hand over its command):

1. **Pin it.** Take the commit it would install from (on GitHub, `git ls-remote https://github.com/<owner>/<repo> HEAD`) and read the skill at that commit, never at a moving branch: its raw files, such as `https://raw.githubusercontent.com/<owner>/<repo>/<commit>/<path>`.
2. **Read it.** Its `SKILL.md` frontmatter (`allowed-tools`, `hooks`) and body (lines and blocks that start with `!`), every file it cites, and its whole `scripts/` folder. Flag a bare `Bash` or a wide scope such as `Bash(curl *)`, a `!` command that writes or fetches, any hook, and any download then run pattern: `curl` or `wget` piped into a shell, `base64` fed to `eval`, a password protected archive, "install this prerequisite first".
3. **Show it.** In the offer panel, each candidate carries its source `<owner>/<repo>`, the pinned commit, and what you flagged, or "nothing flagged in what I read", which is not a guarantee.

Never install a skill yourself. For each skill picked, give the engineer the pinned command to run in their own terminal: `npx skills add <owner>/<repo>#<commit>`. Without `-y` the CLI shows its own risk assessment and asks before it installs, and that answer is theirs. Never add `-y`, `--yes`, `--all`, or `-g`. An MCP server goes the same way: the engineer connects it with the command from the vendor's own docs, never one recalled from a package name.
<!-- TOOL-INSTALL:END -->

- Offer Agent Skills as one panel allowing several picks: "Install relevant Agent Skills for this stack?", every found skill grouped by technology, plus skip and decline. Then MCPs separately, as optional: "Optional MCP servers that could help this stack", plus skip and decline. Never install or connect automatically. Found nothing? Say so and move on; never invent a candidate to fill the panel.
- For each selected skill, hand the engineer its pinned command, `npx skills add <owner>/<repo>#<commit>`, to run in their own terminal. Connecting an MCP is a user config step too (their MCP or connector settings, with the command from the vendor's docs, e.g. `claude mcp add …`); you can't do it for them, so point them there. Once connected the tools are used automatically.

## Step 4: Record

Carry `INSTALLED_SKILLS` / `MCP_SERVERS` / `DECLINED_TOOLS` into the `## Agent skills` section of the `AGENTS.md` you write, in the exact format `agent-prompt.md` gives: one bullet per installed skill, plus compact `Declined:` and `MCP servers:` lines. Use the project's real skills dir, never a hardcoded Claude only path. Declines stop a later run offering again them. Project wide tech at root; area specific in the nested area doc.

No search, install, or connect capability? Skip the offer; note in the report which tools might have a skill or MCP worth a manual look.
