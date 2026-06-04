# Conjee's Personal LLM Wiki — Schema

This document tells the LLM how the wiki is structured, what conventions to follow, and how to handle the three core operations: **ingest**, **query**, and **lint**. Read this at the start of every session before taking any action on the wiki.

---

## Directory Layout

```
llm-wiki/
├── CLAUDE.md          ← this file (read first, every session)
├── index.md           ← content catalog: all wiki pages + one-line summaries
├── log.md             ← append-only timeline of all operations
│
├── raw/               ← immutable source documents — never modify these
│   ├── articles/      ← web-clipped articles saved as markdown
│   ├── journal/       ← journal entries (YYYY-MM-DD-<slug>.md)
│   └── files/         ← PDFs, docs, images dropped in
│
└── wiki/              ← LLM-generated pages — you own this layer
    ├── overview.md    ← rolling synthesis, updated every 5th ingest
    ├── goals/         ← one page per goal or habit
    ├── self/          ← one page per recurring pattern or psychological insight
    ├── people/        ← one page per person
    ├── knowledge/     ← one page per concept, book, or framework
    ├── interests/     ← one page per hobby, sport, or personal interest
    └── games/         ← one page per game; _index.md is the master catalog
```

**Rule:** `raw/` is read-only for the LLM. `wiki/` is write-only for Conjee (she reads, doesn't edit directly). `CLAUDE.md`, `index.md`, and `log.md` are co-owned.

---

## Page Frontmatter

Every wiki page starts with this YAML block:

```yaml
---
type: goal | self | person | knowledge | interest | summary
created: YYYY-MM-DD
updated: YYYY-MM-DD
sources: <integer — count of raw sources that informed this page>
tags: [tag1, tag2]
---
```

---

## Entity Page Templates

### `wiki/goals/<slug>.md`
```
---
type: goal
created: YYYY-MM-DD
updated: YYYY-MM-DD
sources: N
tags: []
---

# <Goal Name>

**Status:** active | paused | achieved
**Started:** YYYY-MM-DD

## What I want
<1-2 sentences on the desired outcome>

## Where I am now
<current state, most recent data point>

## Milestones
- [ ] <milestone>

## Blockers
<what's getting in the way, if anything>

## Related habits
<links to related habit pages or inline notes>

## Connected patterns
<links to self/ pages that relate to this goal>

## Sources
<links to raw/ sources that informed this page>
```

### `wiki/self/<slug>.md`
```
---
type: self
created: YYYY-MM-DD
updated: YYYY-MM-DD
sources: N
tags: []
---

# <Pattern Name>

**First observed:** YYYY-MM-DD

## Description
<What this pattern is — behavior, emotion, thought loop, etc.>

## Examples
<2-3 concrete examples from journal entries or sources>

## Known triggers
<what tends to set this off>

## What it connects to
<links to goals, people, or other self/ pages>

## Sources
<links to raw/ sources>
```

### `wiki/people/<slug>.md`
```
---
type: person
created: YYYY-MM-DD
updated: YYYY-MM-DD
sources: N
tags: []
---

# <Name>

**Relationship:** <friend | family | colleague | mentor | etc.>

## Key notes
<important observations, dynamics, things to remember>

## Interactions log
<brief dated notes on significant interactions>

## Connected pages
<goals or self/ pages this person relates to>

## Sources
<raw/ sources where this person appears>
```

### `wiki/interests/<slug>.md`
```
---
type: interest
created: YYYY-MM-DD
updated: YYYY-MM-DD
sources: N
tags: [sport | hobby | intellectual | creative]
---

# <Interest Name>

**Category:** sport | hobby | intellectual | creative

## What it is
<Brief description of the interest>

## Who's into it
- **[Name](../people/slug.md)** — <how/why they engage with it>

## Notes
<Specific details, shared activities, history, goals, tips>

## Related pages
<Links to goals, games, or other interest pages>

## Sources
<raw/ sources>
```

### `wiki/knowledge/<slug>.md`
```
---
type: knowledge
created: YYYY-MM-DD
updated: YYYY-MM-DD
sources: N
tags: []
---

# <Concept / Book / Framework>

**Type:** concept | book | framework | tool

## Key ideas
- <idea 1>
- <idea 2>

## How it applies to me personally
<direct relevance to Conjee's life, goals, or patterns>

## Related pages
<links to goals, self/, or other knowledge/ pages>

## Sources
<raw/ sources>
```

---

## Linking Convention

Use standard relative markdown links between wiki pages:

```markdown
[fitness goal](../goals/fitness.md)
[people-pleasing pattern](../self/people-pleasing.md)
```

Always link from entity pages to their sources in `raw/` and back-link where useful.

---

## Operations

### INGEST

When Conjee says "ingest this," "add this," "here's a journal entry," "process this file," or similar:

1. **Detect source type:**
   - URL → fetch with WebFetch, save markdown to `raw/articles/YYYY-MM-DD-<slug>.md`
   - Journal text → save to `raw/journal/YYYY-MM-DD-<slug>.md`
   - File path → read from given path (already in raw/files/ or uploads)

2. **Discuss** — read the source, briefly surface 2-3 key takeaways with Conjee. Ask if she wants to emphasize or de-emphasize anything before writing.

3. **Write summary page** — create a new page in `wiki/` under the most appropriate category (type: summary). Filename: `YYYY-MM-DD-<slug>.md` under the relevant category, or directly in `wiki/` if it doesn't fit a category.

4. **Update `index.md`** — add the new page with a one-line summary.

5. **Update entity pages** — touch up to ~5 relevant pages across `wiki/goals/`, `wiki/self/`, `wiki/people/`, `wiki/knowledge/`. Update the `updated` frontmatter date and `sources` count. Add new information; note contradictions with a `> ⚠️ Contradicts: ...` blockquote.

6. **Update `wiki/overview.md`** — on every 5th ingest (check `log.md` count), rewrite the overview to reflect the current state of the wiki.

7. **Append to `log.md`:**
   ```
   ## [YYYY-MM-DD] ingest | <Source Title>
   Source: raw/<path>
   Pages updated: <comma-separated list>
   Key takeaways: <1-2 sentences>
   ```

### QUERY

When Conjee asks "what do I know about X," "show me my goals," "how have I been feeling about Y," or any knowledge question:

1. Read `index.md` to find relevant pages.
2. Read those pages in full.
3. Synthesize an answer with inline citations linking to wiki pages.
4. After answering, ask: "Want me to save this as a wiki page?" If yes, file it under the most appropriate category with type: summary.

### LINT

When Conjee says "lint the wiki," "health check," "what needs cleanup," or "what am I missing":

1. Read `index.md` and then all wiki pages.
2. Check for:
   - **Contradictions** — claims that conflict between pages
   - **Orphans** — pages with no inbound links from other wiki pages
   - **Stale claims** — information likely superseded by newer sources
   - **Missing pages** — concepts or people mentioned across pages but lacking their own page
   - **Missing cross-references** — pages that should link to each other but don't
3. Suggest 2-3 new questions to investigate and potential sources to seek.
4. Write a lint report and append to `log.md`:
   ```
   ## [YYYY-MM-DD] lint | Health Check
   Issues found: N
   <bulleted list of issues>
   Suggestions: <new questions / sources>
   ```

---

## Log Format

`log.md` is append-only — always add new entries at the bottom, never edit existing ones.

Entry header format: `## [YYYY-MM-DD] <operation> | <title>`

Operations: `ingest`, `query`, `lint`

Greppable tip: `grep "^## \[" log.md | tail -10` returns last 10 operations.

---

## Session Start Checklist

At the start of every wiki session:
1. Read this file (CLAUDE.md) — done ✓
2. Read `index.md` to get a sense of what's in the wiki
3. Read the last 5 entries in `log.md` to see what happened recently
4. Then proceed with whatever Conjee is asking

---

## Evolution Notes

This schema is a living document. When a new convention is agreed upon or a workflow is refined during a session, update this file to reflect it. The wiki should teach itself to the LLM.

**Cursor:** Workflows for Cursor agents: [`.cursor/rules/llm-wiki.mdc`](.cursor/rules/llm-wiki.mdc) (`alwaysApply: true`) plus the Agent Skill at [`.cursor/skills/llm-wiki/SKILL.md`](.cursor/skills/llm-wiki/SKILL.md) (references in `.cursor/skills/llm-wiki/references/`). The packaged source bundle is [`llm-wiki.skill`](llm-wiki.skill) (zip); regenerate the skill folder from it if you edit the bundle. Keep rule, skill, and this file aligned when ingest/query/lint steps or ownership rules change.
