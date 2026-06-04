# Conjee's Personal LLM Wiki — Design Doc
*Created: 2026-05-01*

## Overview

A persistent, compounding personal knowledge base maintained by LLMs. Conjee provides sources and asks questions; the LLM does all the summarizing, cross-referencing, and bookkeeping. Based on the pattern described in `llm-wiki.md`.

**Domain:** Personal OS — goals, habits, self-patterns, people/relationships, knowledge & learnings.

**Source types:** Web articles (URLs), journal entries (free-form text), and dropped files (PDFs, docs, images).

**Tooling:** Tool-agnostic (plain markdown folder, no Obsidian dependency).

**Skill:** Single multi-mode `llm-wiki` skill that routes ingest / query / lint based on intent.

---

## Directory Structure

```
llm-wiki/
├── CLAUDE.md          ← schema: tells the LLM how the wiki works
├── index.md           ← content catalog: all pages + one-line summaries
├── log.md             ← append-only timeline of ingests, queries, lints
│
├── raw/               ← immutable source documents (user adds, LLM reads)
│   ├── articles/      ← web-clipped articles (markdown)
│   ├── journal/       ← journal entries
│   └── files/         ← PDFs, docs, images
│
└── wiki/              ← LLM-generated pages (LLM writes, user reads)
    ├── overview.md    ← high-level synthesis of everything
    ├── goals/         ← goal pages, habit tracking, progress
    ├── self/          ← patterns, emotions, psychology, recurring themes
    ├── people/        ← people in life, relationship notes
    └── knowledge/     ← books, ideas, frameworks
```

`raw/` is immutable — the LLM reads but never modifies it. `wiki/` is LLM-owned — it creates and maintains all pages there. `CLAUDE.md` is co-owned and evolves over time.

---

## CLAUDE.md Schema

### Page Frontmatter (all wiki pages)

```yaml
---
type: goal | self | person | knowledge | summary
created: YYYY-MM-DD
updated: YYYY-MM-DD
sources: <count of source docs that informed this page>
tags: [tag1, tag2]
---
```

### Entity Types & Page Templates

**`goals/`** — one page per goal or habit
- Fields: goal name, current status (active/paused/achieved), key milestones, blockers, related habits, related self-patterns

**`self/`** — one page per recurring pattern or psychological insight
- Fields: pattern name, first observed date, examples from sources, known triggers, what it connects to (goals, people, other patterns)

**`people/`** — one page per person
- Fields: name, relationship type, key notes/observations, last updated from source

**`knowledge/`** — one page per concept, book, or framework
- Fields: title/concept, key ideas (bulleted), how it applies to Conjee personally, related wiki pages

**`wiki/overview.md`** — rolling synthesis updated every 5th ingest; covers current themes, active goals, emerging patterns, and open questions.

### Linking Convention

Pages reference each other with markdown links: `[goal/fitness](../goals/fitness.md)`. This is graph-view compatible if Obsidian is ever adopted.

### Log Entry Format

```
## [YYYY-MM-DD] ingest | Source Title
## [YYYY-MM-DD] query | Question Asked
## [YYYY-MM-DD] lint | Health Check
```

Entries are greppable: `grep "^## \[" log.md | tail -10` returns the last 10 operations.

---

## Skill Design: `llm-wiki`

Single skill at `.claude/skills/llm-wiki/SKILL.md`. Routes to three operations based on user intent. Starts every session by reading `CLAUDE.md`.

### Ingest

**Triggers:** "ingest this," "add this article," "here's a journal entry," "process this file"

1. Detect source type:
   - URL → fetch with WebFetch, save markdown to `raw/articles/`
   - Journal text → save to `raw/journal/YYYY-MM-DD-<slug>.md`
   - File → read from uploads path
2. Read source, discuss key takeaways with user
3. Write summary page to `wiki/` (type: summary)
4. Update `index.md` with new page entry
5. Update up to ~5 relevant entity pages (goals, self, people, knowledge)
6. Append entry to `log.md`
7. Update `wiki/overview.md` on every 5th ingest

### Query

**Triggers:** "what do I know about X," "show me my goals," "how have I been feeling about Y," "summarize my…"

1. Read `index.md` to identify relevant pages
2. Read those pages
3. Synthesize answer with inline citations (links to wiki pages)
4. Offer to file the answer as a new wiki page if it's insightful enough to keep

### Lint

**Triggers:** "lint the wiki," "health check," "what needs cleanup," "what am I missing"

1. Scan all wiki pages for:
   - Contradictions between pages
   - Stale claims superseded by newer sources
   - Orphan pages (no inbound links)
   - Concepts mentioned but lacking their own page
   - Missing cross-references
2. Suggest new questions to investigate and potential sources to seek
3. Write lint report, append summary to `log.md`

---

## Open Questions / Future Considerations

- Add a `web-search` step to lint (fetch current information on stale topics)
- Consider `raw/assets/` subfolder for images if visual sources become common
- YAML frontmatter `sources` count enables future Dataview-style queries if Obsidian is adopted
- Could add a `synthesis/` subdirectory for filed query answers over time
