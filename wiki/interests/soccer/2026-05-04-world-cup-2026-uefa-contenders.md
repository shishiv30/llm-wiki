---
type: summary
created: 2026-05-04
updated: 2026-05-04
sources: 5
tags: [soccer, world-cup, uefa, conmebol, analysis, report]
---

# 2026 FIFA World Cup — UEFA + Brazil & Argentina

> **Scope note (2026-05-04):** The live HTML report was expanded to **16** modelled nations (likely R16 pool). This page keeps an earlier **10-nation** blended snapshot (table below). For current nation list, squad counts, scoring prose aligned with code, and canonical tournament cross-refs, see [World Cup 2026 — R16 squads snapshot](data/tournaments/world-cup-2026-r16-squads-snapshot.md) and [`team_aggregate.json`](../../../docs/reports/world-cup-2026-analysis/data/team_aggregate.json).

Illustrative ranking of **10** senior squads: the **eight UEFA** sides used in the refit plus **Argentina** and **Brazil**, re-estimated on the same pipeline (Wikipedia squads, FPL/Wikipedia 2025-26 club layer, recency-weighted tournament form, blended model).

**Live report:** [`docs/reports/world-cup-2026-analysis/index.html`](../../../docs/reports/world-cup-2026-analysis/index.html) · [中文版](../../../docs/reports/world-cup-2026-analysis/index.html?lang=zh)

## Top 3 (blended) — latest rebuild

| Rank | Country | Blended | Narrative | Recent form | Data |
|------|---------|---------|-----------|-------------|------|
| 1 | Argentina | 80.1 | 95 | 88.8 | 69.9 |
| 2 | Spain | 70.4 | 96 | 67.0 | 61.8 |
| 3 | Croatia | 67.6 | 84 | 44.0 | 83.8 |

**Argentina** jumps to #1: **WC 2022 winner** dominates the **recent-form** axis (only **WC 2018 + WC 2022** are used for CONMEBOL — no Euro / Nations League), combined with a strong **data** block (high intl caps/goals in the squad table + solid 2025-26 club totals). **UEFA club pedigree** for Argentina is **0** in this dataset (pedigree table is by European nation of clubs, not CONMEBOL FA).

**Brazil** (re-estimated): blended **~51** (mid-table). Recent form is **two QF exits** (2018, 2022) under the same WC-only axis — much lower than Argentina’s champion spike. Data is respectable (EPL-linked core + Wikipedia club rows) but does not offset the tournament axis like Argentina’s title run.

## Full blended order (10)

Argentina · Spain · Croatia · France · Portugal · Brazil · England · Germany · Netherlands · Belgium

## Simulated bracket (same WC 2026 wiring)

- **Final:** Argentina over Spain  
- **SF:** Spain over Germany · Argentina over Croatia  
- **QF:** includes Argentina, Spain, Croatia (among others)

## Blend & data (unchanged formula)

- **Blended:** `0.12 × narrative + 0.38 × recentForm + 0.50 × data`
- **UEFA recent form:** Euro 2024, WC 2022, WC 2018, Nations League 2022-23 with recency-first weights in [`recent_form.mjs`](../../../docs/reports/world-cup-2026-analysis/recent_form.mjs)
- **Argentina / Brazil recent form:** **WC 2018 + WC 2022 only**
- **Data:** 2025-26 club-season squad aggregates (dominant) + lighter intl + UEFA club finals pedigree [`uefa_competitions.mjs`](../../../docs/reports/world-cup-2026-analysis/uefa_competitions.mjs)

## Scope and caveats

- **10 squads:** Argentina, Belgium, Brazil, Croatia, England, France, Germany, Netherlands, Portugal, Spain  
- Squad tables are a **Wikipedia snapshot**; caps/intl goals are **career** fields on the wiki — Brazil’s summed intl goals can look low if the listed squad skews young; treat as illustrative  
- Bracket still uses the full **48-team** shell from [`world-cup-2026.md`](data/tournaments/world-cup-2026.md); unmodelled nations use a default score in ties

## Connected pages

- [FIFA World Cup](competitions/fifa-world-cup.md)
- [UEFA Euro Championship](competitions/uefa-euros.md)
- [WC 2026 fixture](data/tournaments/world-cup-2026.md)

## Sources

- [`docs/reports/world-cup-2026-analysis/build_report.mjs`](../../../docs/reports/world-cup-2026-analysis/build_report.mjs)
- [`docs/reports/world-cup-2026-analysis/recent_form.mjs`](../../../docs/reports/world-cup-2026-analysis/recent_form.mjs)
- [`docs/reports/world-cup-2026-analysis/uefa_competitions.mjs`](../../../docs/reports/world-cup-2026-analysis/uefa_competitions.mjs)
- [`docs/reports/world-cup-2026-analysis/data/team_aggregate.json`](../../../docs/reports/world-cup-2026-analysis/data/team_aggregate.json)
