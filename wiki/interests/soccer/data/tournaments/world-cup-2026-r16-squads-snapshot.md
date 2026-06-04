---
type: summary
created: 2026-05-04
updated: 2026-05-04
sources: 16
tags: [soccer, world-cup, 2026, squads, players, snapshot]
---

# World Cup 2026 — R16 squads snapshot

_Generated 2026-05-04 by the analysis report build (`docs/reports/world-cup-2026-analysis/build_report.mjs`). This page summarises the wider modeled squad pool (now **16 nations**, the most likely R16 contenders) and the new Wikipedia-derived per-player fields that feed into [`docs/reports/world-cup-2026-analysis/index.html`](../../../../../docs/reports/world-cup-2026-analysis/index.html)._

## Modeled nations (16)

UEFA core (10): Belgium, Croatia, England, France, Germany, Netherlands, Portugal, Spain, plus Switzerland (Euro 2024 QF). CONMEBOL (3): Argentina, Brazil, Uruguay. CAF (1): Morocco (WC 2022 SF). AFC (1): Japan. CONCACAF (2): Mexico, USA (co-hosts).

The full list is the source of truth for the report's coverage; bracket simulation still uses the WC 2026 12-group fixture clustering, with the remaining 32 group-stage teams treated as low-strength placeholders (default blended 31).

## Sources (per-nation Wikipedia pages)

- [Argentina national football team](https://en.wikipedia.org/wiki/Argentina_national_football_team)
- [Belgium national football team](https://en.wikipedia.org/wiki/Belgium_national_football_team)
- [Brazil national football team](https://en.wikipedia.org/wiki/Brazil_national_football_team)
- [Croatia national football team](https://en.wikipedia.org/wiki/Croatia_national_football_team)
- [England national football team](https://en.wikipedia.org/wiki/England_national_football_team)
- [France national football team](https://en.wikipedia.org/wiki/France_national_football_team)
- [Germany national football team](https://en.wikipedia.org/wiki/Germany_national_football_team)
- [Japan national football team](https://en.wikipedia.org/wiki/Japan_national_football_team)
- [Mexico national football team](https://en.wikipedia.org/wiki/Mexico_national_football_team)
- [Morocco national football team](https://en.wikipedia.org/wiki/Morocco_national_football_team)
- [Netherlands national football team](https://en.wikipedia.org/wiki/Netherlands_national_football_team)
- [Portugal national football team](https://en.wikipedia.org/wiki/Portugal_national_football_team)
- [Spain national football team](https://en.wikipedia.org/wiki/Spain_national_football_team)
- [Switzerland national football team](https://en.wikipedia.org/wiki/Switzerland_national_football_team)
- [United States men's national soccer team](https://en.wikipedia.org/wiki/United_States_men%27s_national_soccer_team)
- [Uruguay national football team](https://en.wikipedia.org/wiki/Uruguay_national_football_team)

Plus per-player Wikipedia pages, fetched once and cached locally in `docs/reports/world-cup-2026-analysis/data/wiki_player_cache.json` and `docs/reports/world-cup-2026-analysis/data/wiki_player_age_cache.json`.

## Per-player schema additions

Build step now extracts the following from each player's Wikipedia page (in addition to the previous club season apps/goals + birthdate-based age):

- **Height** — meters, parsed from the infobox `Height` row (accepts `1.85 m` and `5 ft 11 in` forms).
- **Preferred foot** — `left | right | both`, scanned from the lead paragraph.
- **Honours trophy index** — counts year tokens against major-tournament labels in the `Honours` section: UEFA Champions League, UEFA European Championship/Euro, FIFA World Cup (excludes Club World Cup), Copa América, AFC Asian Cup. Total is the sum across these five labels and is used in the `valueProxy` calculation.
- **Season assists** — best-effort from the "Appearances and goals by club" table when an Assists column is present (most pages do not expose this).

These fields back the **R16 squad roster** section in the report (every player, sortable, filterable) and the new **Value** column in the **Top players** table.

## Scoring change summary

Canonical formulas match [`build_report.mjs`](../../../../../docs/reports/world-cup-2026-analysis/build_report.mjs) (`playerLatestFormScore`, `valueProxy`, `dataScore`, blended weights):

- **`playerLatestFormScore`** — `(intlGoals × 1.8 + caps × 0.045 + clubGoals × 0.8 + clubAssists × 0.5 + clubApps × 0.08) × ageWeight`. International slice uses career caps/goals from squad rows; club slice uses the unified club layer (FPL minutes→apps where matched, else Wikipedia 2025–26 league rows). **`ageWeight`** peaks around ages **24–29** (same curve as elsewhere in the pipeline). If there is **no** club layer for a player, the formula reduces to `(intlGoals × 1.8 + caps × 0.045) × ageWeight`.
- **`valueProxy`** — `((clubGoals + 0.7×clubAssists) + 0.06×clubApps + 1.5×honoursTotal) × ageWeight + 0.4×intlGoals` — transfer-market-style proxy when explicit valuations are not scraped.
- **`dataScore`** — unchanged weight recipe but min-max normalisation spans **16** nations rather than 10, so absolute team scores shift slightly vs older builds.
- **`recentFormScore`** — defined for the six added nations (Switzerland on full UEFA-track finishes; Morocco / USA / Mexico / Japan / Uruguay on WC-only axis where applicable).

## Canonical tournament facts vs report HTML

Euro 2024 knockout **facts** are authoritative in [UEFA European Championship (2024)](uefa-euro-2024.md) and in machine-readable form in [`soccer-data-pipeline/data/euro_supplement.ndjson`](../../../../../soccer-data-pipeline/data/euro_supplement.ndjson) (CC0 / openfootball). Quarter-finals **2024-07-05/06** are Portugal 0–0 France (France advanced on penalties), Spain 2–1 Germany, England 1–1 Switzerland (England advanced on penalties), Netherlands 2–1 Turkey; **Spain 2–1 France** is the **semi-final** (2024-07-09), not a quarter-final.

The analysis report’s embedded Euro summary (`EURO_KNOCKOUT_ROWS` in `report_template.html`) must stay aligned with those sources (a May 2026 review fixed an earlier HTML-only drift).

**`raw/` (llm-wiki):** per repo rules, paths under `raw/` are **immutable** uploads/clips — factual corrections are filed in **wiki** pages and in **`docs/reports/...`**, not by rewriting `raw/` sources.

## Build runtime

- First-fill (cold caches): ~10–15 minutes at `WIKI_FETCH_BUDGET=900`.
- Subsequent rebuilds: cache-only (`WIKI_FETCH_BUDGET=0`), under a minute, no network beyond the 16 squad pages and FPL CSV.

## Related pages

- [World Cup 2026 fixture / bracket shell](world-cup-2026.md)
- [UEFA Champions League 2025-26 snapshot](uefa-champions-league-2025-26.md)
- [Soccer data pipeline](../../concepts/data-pipeline.md)
- Report itself: [`docs/reports/world-cup-2026-analysis/`](../../../../../docs/reports/world-cup-2026-analysis/)
