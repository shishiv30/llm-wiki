# World Cup 2026 analysis report (`index.html`)

## How `index.html` is generated

1. **`build_report.mjs`** (requires network) fetches:
   - English Wikipedia API — national-team “current squad” HTML for each country in `NT_PAGES` (**17** UEFA/CONMEBOL/AFC/CONCACAF sides, including **Norway**)
2. It parses squads, calls **`wiki_club_snippet.mjs`** for 2025–26 club rows on **all** modeled players (with disk cache), merges **`recent_form.mjs`**, **`uefa_competitions.mjs`**, **`ucl_recent.mjs`**, and runs **`bracket_sim.mjs`**. There is **no** Fantasy Premier League / EPL Opta CSV join.
3. It writes **`data/*.json`** (`squads.json`, `players_enriched.json`, `team_aggregate.json`, `bracket.json`, …) and builds an **`embedded`** object.
4. It reads **`report_template.html`**, replaces the placeholder **`__EMBEDDED_JSON__`** with `JSON.stringify(embedded)` (HTML-safe), and writes **`index.html`**.

```bash
# Optional: refresh UCL-by-nation + UEFA pedigree snapshots from Wikipedia (writes data/*_snapshot.json)
node docs/reports/world-cup-2026-analysis/scripts/fetch_competition_snapshots.mjs

node docs/reports/world-cup-2026-analysis/build_report.mjs
node docs/reports/world-cup-2026-analysis/review_report.mjs
node docs/reports/world-cup-2026-analysis/audit_top50_stars.mjs   # writes data/TOP50_STARS_AUDIT.md
```

When `data/ucl_recent_snapshot.json` and/or `data/uefa_competitions_snapshot.json` exist and validate, **`ucl_recent.mjs`** / **`uefa_competitions.mjs`** prefer them over hand-maintained static tables (offline builds without those files still work).

**Refresh Wikipedia club apps/goals (2025–26 table rows)** after parser changes or stale `wiki_player_cache.json`:

```bash
SKIP_WIKI_CLUB_CACHE=1 node docs/reports/world-cup-2026-analysis/build_report.mjs
# alias: FRESH_WIKI_CLUB=1
```

**Refetch only weak-source cache rows** (infobox / stale row / `most_recent_fallback`) without wiping the whole club cache:

```bash
REFETCH_WEAK_WIKI_CLUB=1 node docs/reports/world-cup-2026-analysis/build_report.mjs
```

**Manual club stats (optional):** `data/player_club_overrides.json` is a JSON object keyed by player `wikiSlug` with `{ leagueApps, leagueGoals, seasonAssists?, season?, leagueName? }`. Rows are merged **after** the Wikipedia club pass and set `source: manual_override` (no 2025–26 vs 2026 blend). Use when a page has no parsable season row.

**Strict club coverage (optional):** `REQUIRE_CLUB_LAYER=1 node .../build_report.mjs` exits **non-zero** if any modeled player still has no `clubLayer` after wiki + overrides — forces you to fix Wikipedia or add overrides.

## Data freshness checklist (read-only)

```bash
node docs/reports/world-cup-2026-analysis/scripts/audit_data_freshness.mjs
```

Prints `missing_player_report` totals, optional snapshot `generatedAt` timestamps, nations with **weak Wikipedia club ratio** above 0.25, and a **`wiki_player_cache.json`** hint: share of `source: split_2025_26` rows **without** `blendCal2026` (old cache hits skip the 0.65/0.35 calendar-2026 blend until a fresh fetch). Exit code is always **0** (informational).

## Score dimensions in the report

- **Blend:** `(4/9)×recentForm + (5/9)×data` (`forecast_spec.mjs` → `BLEND_WEIGHTS`).
- **Recent form:** only **WC 2022**, **Euro 2024**, and **Nations League 2024–25** (no WC 2018, no NL 2022–23); CONMEBOL modeled sides use **WC 2022** only (`recent_form.mjs`).
- **Data score:** linear mix in `DATA_SCORE_WEIGHTS` (see `forecast_spec.mjs`; **12** axes including **`eliteTop11Form`**). Weights **must sum to 1** (asserted at module load in `forecast_spec.mjs` and checked again in `review_report.mjs`). Per-player club counting stats use **`0.65×(split 2025–26 row) + 0.35×(calendar-year 2026 league row)`** when both exist on the same Wikipedia club table (`wiki_club_snippet.mjs` + `build_report.mjs`). **`squadFormTop26`** and **`eliteTop11Form`** use `playerLatestFormScore` on that blended `clubLayer`. Nation-level **`intlGoals` / `clubGoals` / apps / `defWork`** axes **partially overlap** those same signals by design (see `KNOWN_OMISSIONS_STATIC` and embedded `modelNotes.dataScoreOverlap`). **`ucl2526` / `ucl2425`** remain federation-level club counts. Roster↔UCL knockout overlap (`uclKnockoutRoster2526/2425`) is **diagnostic**. **`uefa_competitions`** tables are **context only**. In `teamAgg`, **`wikiLeagueGoals` / `wikiLeagueApps`** match **`clubLeagueGoals` / `clubLeagueApps`** (blended `clubLayer` totals used in scoring), not raw wiki-primary-row-only sums.

- **`index.html`** section **“How final scores are built”** (`#sec-score-breakdown`): pick a nation to see **blendBreakdown**, **dataScoreBreakdown** (every `forecast_spec.mjs` linear axis: raw, normalized 0–100 input, `weight × input`), and **recentFormBreakdown** (per-tournament rows).
- Same structure is on each row in **`data/team_aggregate.json`** and in the embedded **`teamAgg`** seed JSON.

### Cross-country Top 100 table (display-only sort)

The **Top players** section default ordering uses a **table score** that is **not** the same axis as **Top26 / Top11** national modeling:

`playerLatestFormScore + 0.28×valueProxy + starAnchorTableBonus(name)`

where `starAnchorTableBonus` comes from folded-name matches to **`star_anchors.mjs`** (`(51−rank)×0.11`). **Every anchor name present on the modeled roster is guaranteed a Top-100 row**; remaining rows are the highest display scores among everyone else. **National `dataScore` / `blendedScore` still use plain `playerLatestFormScore` only.** The HTML table shows both **Model** (`playerLatestFormScore`) and **Table** (display) columns.

Non-EPL players: priority is **`split_2025_26`** → **`split_2024_25`** → Liga MX halves → calendar leagues → fallbacks (`wiki_club_snippet.mjs`).

## Chinese (`?lang=zh`) vs English

| Layer | Where it lives | Notes |
|--------|----------------|-------|
| Page chrome, section titles, table headers, methodology blurbs | `report_template.html` → `I18N.zh` | Main UI copy |
| Country names (Chinese UI) | `COUNTRY_ZH` in template; **`zh_locale.mjs`** exports the same map for build-time strings | Keep in sync |
| R32 bracket slot labels | `R32_LABEL_ZH` in template | Mirrors `bracket_sim.mjs` labels |
| Player names | `PLAYER_ZH` (template) + **`data/zh_players_manual.json`** (only entries where value ≠ English key are embedded in `zhLexicon.players`) + `trPlayer()` fold match | Unmapped names stay English |
| Height in QF + per-nation highlight tables | Same `p.height` as top-100 / R16 roster | Column `T.qfHeight` (“Ht (m)” / “身高(米)”) |
| Club names | **`zh_clubs.mjs`** → `resolveClubZh()` → `zhLexicon.clubs` | Covers all clubs in current `players_enriched` |
| Source keys (`split_2025_26`, `calendar_year_league`, `liga_mx_*`, …; legacy `fpl` if old cache rows) | `SOURCE_ZH` in template | Add keys when `wiki_club_snippet.mjs` emits new `clubLayer.source` values |
| Tournament / stage chips | `TOURNAMENT_ZH`, `STAGE_ZH` in template | Data still stores English codes |
| Bracket warning / simulation note | **`bracketNotes`: `{ en, zh }`** in embedded JSON | Built in `zh_locale.mjs` |
| Model formula blurbs (for consumers / future UI) | **`modelNotes`: `{ en, zh }`** in embedded | Replaces legacy single-language `blendDescription` fields |

Raw squad **data** (player names, clubs, positions) stays **English** in JSON by design; the template translates at render time using the maps above.

## Files

| File | Role |
|------|------|
| `scripts/fetch_competition_snapshots.mjs` | Optional: Wikipedia → `data/ucl_recent_snapshot.json`, `data/uefa_competitions_snapshot.json` |
| `scripts/publish_gh_pages.sh` | Push `index.html` + `vendor/chart.umd.min.js` to `gh-pages` (default: `shishiv30/report_test`) |
| `scripts/audit_data_freshness.mjs` | Read-only: coverage, snapshot ages, high `weakRatio` nations |
| `build_report.mjs` | Pipeline + `embedded` payload |
| `star_anchors.mjs` | Consensus star list + `starAnchorTableBonus` (Top 100 **table** sort only) |
| `report_template.html` | Static HTML/JS + i18n tables + chart wiring |
| `zh_clubs.mjs` | Club EN → 简体 + `resolveClubZh` |
| `zh_locale.mjs` | `COUNTRY_ZH`, bracket-note ZH, `MODEL_NOTES_ZH` |
| `data/zh_players_manual.json` | Optional player-name overrides for `zhLexicon` |
| `data/player_club_overrides.json` | Optional `{ wikiSlug: { leagueApps, leagueGoals, ... } }` merged before `clubLayer` |
