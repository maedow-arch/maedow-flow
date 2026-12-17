# Step 1: The brief

The brief is the engineer's, in their words. Every later step is judged against it: a reference is kept if it serves it, a direction is shown if it answers it. A brief the agent wrote alone is the agent's taste with extra steps.

## What it holds

| Part | Question | Example of a usable answer |
| :--- | :--- | :--- |
| For whom | Who opens this, and why? | "Recruiters and CTOs who give a portfolio 30 seconds" |
| The feeling | What should they feel, or think, when they leave? | "This one builds things that hold, and enjoys it" |
| The words | Three to five words for the look | "lively, sharp, warm, confident" |
| Must not look like | What it must never be mistaken for | "Claude's cream and orange, a SaaS template, a dark hacker theme" |
| The key screens | The two screens that carry the product | "the home page, a project page" |
| What stays | Anything fixed: a logo, a brand color, a font, a language | "the name, French and English" |

## How to ask

- Draft from what you already know, then ask. `AGENTS.md`, `docs/scope/` and the current screens give the audience and the key screens; a redesign gives the rejections. Propose a draft for each part and ask the engineer to correct it, rather than an empty form.
- One question per part they have not answered, through the agent's picker (`AskUserQuestion` on Claude Code: two to four concrete options drawn from the product, the picker adds its own free text option), else plain text.
- Push for the "must not look like" list. It counts as much as the words: it rules out the generic directions in advance. Name the look defaults (`steps/directions.md`) the project is closest to, and ask which ones the engineer wants out.
- Vague words get one follow-up. "Modern" or "clean" mean nothing alone: ask what product already feels that way to them. Their answer is often the first reference.
- Never paraphrase the engineer's words into nicer ones. Their words go into the record as they said them.
- When the engineer hands the question back ("what would you say?"), answer it: read what speaks for them (their CV, their repositories, their shipped products), name the tension their work resolves, and propose one sentence with two variants that lean differently. Then ask them to pick, merge or rewrite. What goes into the record is their version, not your proposal.
- A positioning that changes during the brief ("I no longer want to be sold as X") changes the product's words too. Note it in the record. The previews keep the current content, except a headline the brief now contradicts: that one becomes a provisional line, the same in every direction and marked as such in the record. The rewrite of the site's text is its own lot.

## The gate

Write the brief to `docs/design/direction.md`:

```markdown
# Direction visuelle

Status: brief

## Brief

- Pour qui : …
- Le sentiment : …
- Les mots : …
- Ne doit pas ressembler à : …
- Les écrans clés : …
- Ce qui reste : …
```

(Headings and labels in the project's language; this example is French.)

Read it back and ask the engineer to confirm or correct it. Move on only on their yes, then set `Status: sources`.
