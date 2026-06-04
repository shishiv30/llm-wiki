# Interest Topic Enrichment — Design Doc

**Date:** 2026-05-01  
**Status:** Approved — executing

---

## Goal

Enrich all 13 interest/hobby pages from single stub `.md` files into rich, web-sourced sub-directory knowledge bases. Each topic gets a custom data model appropriate to its category, with both a timeless foundation layer and a current snapshot section dated 2026-05-01.

---

## Category 1 — Sports
*Topics: Soccer, Skiing, Swimming, Pickleball, Badminton*

```
wiki/interests/<sport>/
├── _index.md          ← hub: overview, current snapshot, key stats
├── rules.md           ← full rules, field/court dimensions, violations
├── positions.md       ← roles, tactics, strategy (team sports)
├── players/           ← one page per notable player
├── clubs/             ← one page per club/team (team sports only)
└── competitions/      ← one page per major tournament/league
```

**Player page fields:** name, DOB, nationality, position, current club, career stats, honors, playing style, current season snapshot.  
**Club page fields:** founded, country, stadium, capacity, current squad/manager, honors, current season standing.  
**Competition page fields:** format, frequency, current champion, all-time records, current edition snapshot.

---

## Category 2 — Intellectual Interests
*Topics: Science, Technology, Artificial Intelligence, Electronics*

```
wiki/interests/<topic>/
├── _index.md          ← field overview + current snapshot
├── concepts/          ← one page per key concept/subfield
├── figures/           ← one page per notable person
├── timeline.md        ← major breakthroughs chronologically
├── tools-and-resources.md
└── current.md         ← today's trends, recent news, frontier topics
```

---

## Category 3 — Creative & Leisure Hobbies
*Topics: Music, Painting, Lego, Watching TV*

**Music:** `genres/`, `artists/`, `instruments/`, `production.md`  
**Painting:** `movements/`, `artists/`, `techniques/`, `materials.md`  
**Lego:** `themes/`, `sets/`, `techniques/`  
**Watching TV:** `shows/`, `platforms/`, `genres/`

---

## Execution

Three parallel subagents, one per category. Each writes only to its assigned `wiki/interests/<topic>/` subdirectories. Old stub `.md` files are renamed to `<slug>-stub.md` and content merged into `_index.md`. Index and log consolidated by orchestrator after all agents complete.

---

## Conventions

- All pages use YAML frontmatter: `type: interest`, `created: 2026-05-01`, `updated: 2026-05-01`, `sources: N`, `tags: [...]`
- Relative links between pages
- Current snapshot sections clearly dated: `*Snapshot: 2026-05-01*`
- Sources section on every page citing web URLs used
