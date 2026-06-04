# LLM Wiki Skill Redesign — Design Doc

**Date:** 2026-05-01  
**Status:** Approved — executing  
**Source:** `/sessions/optimistic-nifty-gates/mnt/llm-wiki/llm-wiki.md`

---

## Goal

Rewrite the `llm-wiki` Cowork skill from a mechanical routing guide into a richer, philosophy-grounded skill that:
1. Communicates the compounding-wiki concept (not RAG)
2. Adds missing features (query answers filed back, Obsidian tips, CLI search notes, lint source suggestions)
3. Follows the skill-creator's progressive-disclosure pattern (lean SKILL.md + references/)
4. Has an optimized trigger description from the `run_loop.py` optimizer

---

## File Structure

```
llm-wiki/
├── SKILL.md                   ← lean routing layer (~150 lines)
└── references/
    ├── philosophy.md          ← the "why": compounding wiki, not RAG
    └── operations.md          ← the "how": full step-by-step for all 3 ops
```

---

## SKILL.md Design (~150 lines)

- **Frontmatter**: `name: llm-wiki`, optimized description
- **1-paragraph intro**: compounding-wiki philosophy in plain language
- **Session start checklist**: 5 steps (find wiki → CLAUDE.md → index.md → log.md → proceed)
- **Routing table**: ingest / query / lint / ambiguous
- **Per-operation summary**: 3-5 lines each + pointer to `references/operations.md`
- **Reference pointers**: when to read philosophy.md vs operations.md

---

## references/philosophy.md Design

Sourced from `llm-wiki.md`:
- Core idea: compounding vs. RAG
- Three-layer architecture (raw / wiki / schema)
- Human's job vs. LLM's job
- Why it works (LLM does the bookkeeping)
- Obsidian tooling tips (web clipper, graph view, Marp, Dataview)
- CLI/search note (qmd for large wikis)

---

## references/operations.md Design

Full detail for each operation:

**INGEST** — 7 steps + new: offer to file good synthesis back into the wiki  
**QUERY** — 4 steps + new: explicitly offer to save good answers as wiki pages  
**LINT** — 5 steps + new: suggest sources to ingest (not just questions)  
**File naming conventions**  
**Tone & style guidelines**

---

## Description Optimization

After writing the skill, run `run_loop.py` with 20 eval queries (10 should-trigger, 10 near-miss) to find the best trigger description. Apply winning description to frontmatter before packaging.

---

## Success Criteria

- SKILL.md under 200 lines
- All three operations covered in references/operations.md with full detail
- philosophy.md captures the llm-wiki.md core ideas faithfully
- Trigger description achieves >80% accuracy on held-out eval set
