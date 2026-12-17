# Step 3: The references

Five real products, already shipped, that solve the same problem or speak to the same audience. They give the structure (what a strong screen of this kind holds, in what order) and, for the ones the engineer loves, the mood. The directions of step 4 are built from them.

## Search narrow, not wide

Sources answer best on a precise target: a screen, a flow, a section. "A portfolio" returns noise; "a developer portfolio home page with a project list" returns material. Build the queries from the brief:

- one per key screen (the two of the brief), in the product's category;
- one or two from the brief's words, applied to the same screens ("playful", "editorial", "bold type");
- one outside the category, when the brief's feeling lives elsewhere (a record label's site for "lively", a sports brand for "energetic"). Say so when you show it.

Query every connected source. Leave out what the brief's "must not look like" list names, and what falls into a look default the engineer wants out (`steps/directions.md`).

## Show them, one by one

**The engineer cannot see what the sources return.** The images a source sends back reach the agent only; the engineer's terminal or editor does not show them. A candidate judged from its name and one line is judged blind. So, before the first question:

1. Write a page, `docs/design/references.html`: per candidate, its number, its name, one line on what it is, the screenshot (the source's own image URL, never a copy in the repository), a link to the full page capture when the source has one, and a link to the live site. A candidate without a source image (a site the engineer named) gets a screenshot taken with the session's browser tool, kept outside the repository.
2. Open it in the engineer's browser (`start` on Windows, `open` on macOS, `xdg-open` on Linux) and ask whether they see the screenshots. Nothing is asked about a candidate before that yes.
3. Say that a capture can be older than the site: when the engineer sees that the live site has changed, the two versions are judged apart.

Then, for each candidate: keep or drop? Four to eight candidates, so that five survive. The engineer may answer for all of them at once, by number.

When the engineer keeps one, ask what they like in it, in their words, and write one sentence on what the directions will take from it: its structure, its type, its color, its rhythm, its motion. A reference kept without that sentence teaches nothing.

## Structure from what shipped, mood from what inspires

A reference from Mobbin, Refero, Inspo or a live site can give structure. A visual from a gallery (Dribbble, template marketplaces) gives only mood: an illustration, an animation, a palette. Never the structure of a screen: it never had to hold real content.

## The gate

Add to the record, one block per reference kept:

```markdown
## Références

1. **<produit>** (<source>, <lien>) : ce qu'on lui prend.
```

And the dropped ones on one line, with the reason the engineer gave: they say as much about the brief as the kept ones.

At least three kept to move on; fewer, offer another round of search, or step 2 again for another source. Then set `Status: directions`.
