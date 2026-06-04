# Keyword Graph Expansion — Design Doc

**Date:** 2026-05-01  
**Status:** Approved — executing

---

## Goal

Continuously expand the wiki knowledge graph by extracting unlinked named entities and key concepts from existing pages, judging their value, and creating appropriately-deep pages for each. Simultaneously rebuild all `_index.md` files as navigable tiered category pages.

---

## Extraction Profile

**Named entities + key concepts (Option B):**
- Proper nouns: awards (Ballon d'Or), venues (Camp Nou), organizations (FIFA, Hugging Face), rival players/figures
- Technical terms in backticks or bold: `PyTorch`, `CUDA`, **pressing**, **wet-on-wet**
- Terms appearing 3+ times across different pages (cross-page frequency = importance signal)
- Acronyms not already covered: FIFA, UEFA, BWF, DAW, GAN

---

## Hop Distance Rules

| Hops from person | Content depth | Verdict |
|-----------------|---------------|---------|
| 0 | Person pages (Conjee, Wendy, Joey) | Existing |
| 1 | Interest hubs (_index.md) | Existing |
| 2 | Sub-category pages | Existing |
| 3 | Leaf entity pages (messi.md, transformers.md) | Existing |
| 4–6 | Keywords extracted from leaf pages | `FULL` |
| 7–9 | Peripheral references | `STUB` |
| 10+ | Too distant — don't create page | `CATEGORY_LINK` |

---

## Phase 1 — Extraction Script

Python script scans all `.md` files (excluding `*-stub.md`). Extracts:
- Capitalized multi-word proper nouns via regex
- Backtick-wrapped terms
- Bold terms (not headers)
- Acronyms (2–6 uppercase letters)
- High-frequency terms (3+ occurrences across different pages)

Cross-references against existing page slugs to find gaps.

Outputs: `docs/keyword-audit/candidates.json`

Each candidate: `{ term, slug, frequency, sources[], hop_distance, category }`

---

## Phase 2 — LLM Judgment (single batch)

Full candidate list → single LLM call → verdict per term:

- `FULL` — rich page, web-researched, correct subdirectory
- `STUB` — 3-section minimal page (What it is · Category · Sources)  
- `CATEGORY_LINK` — insert inline link to nearest parent category in source pages
- `SKIP` — too generic, already covered, or not meaningful

Outputs: `docs/keyword-audit/decisions.json`

---

## Phase 3 — Category Index Rebuilding

All `_index.md` files rebuilt with:
- `type: category` frontmatter
- Sections per sub-type with page count headers
- Every child page as a linked bullet with one-line description
- Summary stats (total pages, family members, snapshot date)

---

## Phase 4 — Parallel Content Creation

Three simultaneous agents:
1. **FULL agent** — web research + full pages in correct subdirectories
2. **STUB agent** — minimal stub pages for peripheral terms
3. **LINK agent** — insert `CATEGORY_LINK` inline wikilinks in source pages

---

## Category Node Format

```markdown
---
type: category
created: YYYY-MM-DD
updated: YYYY-MM-DD
tags: [category, <topic>]
---

# [Topic Name]

**N pages** · [type] · [family members]

## [Sub-section A] (N)
- [Page](path.md) — one-line description

## [Sub-section B] (N)
- [Page](path.md) — one-line description

## Reference
- [rules.md] · [timeline.md] · [tools.md]
```
