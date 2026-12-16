# Test Mode: install (only when a chosen tool is missing)

Read this only when Step 5 of `SKILL.md` finds a chosen tool, E2E tool, or addon missing. Then return to `SKILL.md`: Step 6 on a first run, else Step 7.

Confirm first:

```
Ask: "<missing tools> not installed. Install now?"  (header: "Install")
- "Yes, install and continue": "Run the install with the detected package manager, then write tests"
- "No, write runnable stubs": "Skip install; write tests I can run once I install the tools myself"
```

Yes: install with the detected package manager, shown here as `<pkgmgr>` (the detected npm / yarn / pnpm / bun; for Python/Go use the language's manager):

```bash
<pkgmgr> add -D vitest                                            # unit
<pkgmgr> add -D @testing-library/<framework> @testing-library/user-event @testing-library/jest-dom  # addon
<pkgmgr> add -D @playwright/test && <pkgmgr> exec playwright install  # E2E (Playwright)
<pkgmgr> add -D cypress                                          # E2E (Cypress)
pip install pytest pytest-mock                                    # Python
go get <testify module path>                                      # Go
```

No version in these commands: the package manager resolves the current one (MF-013). Before writing the tool's config, read its current setup guide (Context7 when connected, else the official docs): config keys and plugin names move between major versions.

"No": record `INSTALL=deferred`; write complete tests anyway, the run command is reported as "run after installing".
