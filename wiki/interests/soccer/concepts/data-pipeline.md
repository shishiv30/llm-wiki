---
type: knowledge
created: 2026-05-01
updated: 2026-05-04
sources: 11
tags: [soccer, data, pipeline, analytics, tool]
---

# Soccer Data Pipeline

**Type:** tool

## What it is

A local Python pipeline that pulls football data from 5 free/open-source sources and merges them into three canonical JSON files. Lives at `soccer-data-pipeline/` in the wiki folder.

## Data sources used

**StatsBomb Open Data** — the gold standard free football dataset. No auth needed. Hosted on GitHub. Includes full event-level data (every pass, shot, tackle, press) with player positions and lineups. Free competitions covered:
- UEFA Champions League — 18 seasons (2003/04 through 2020/21)
- FIFA World Cup — 2018 (Russia) and 2022 (Qatar)
- UEFA Euro — 2020 (played 2021) and 2024
- La Liga and Premier League sample seasons

**FBref** (via `soccerdata` library) — season-level player stats for the top 5 European leagues + Champions League from 2017–2025. Includes goals, assists, xG, xAG, progressive passes, tackles, and more. Scraped politely with rate-limiting.

**Understat** (via `understatapi`) — shot-level xG/xA for every shot in EPL, La Liga, Bundesliga, Serie A, Ligue 1 since 2014/15. The best free source for expected goals.

**Football-Data.co.uk** — simple CSV downloads with match results + shots, corners, cards, and betting odds. Free, no auth. Cached under `soccer-data-pipeline/data/raw/football_data/{season}/`; the wiki builder reads **1993/94 through 2025/26** for the top five leagues (early **E0** seasons include **462** fixtures in the 22-club era).

**Transfermarkt** (via `soccerdata`) — market values, transfer history, height/weight/foot, contract info. Best for player bio enrichment.

## Output files

| File | Contents | Est. size |
|------|----------|-----------|
| `data/players.ndjson` | ~50,000+ unique players, one JSON per line | ~200 MB |
| `data/matches.ndjson` | ~59k+ matches (top 5 leagues 1993–2026 + StatsBomb WC 2018 / UCL samples, etc.) | varies |
| `data/appearances.ndjson` | Player × match cross-reference table | ~150 MB |

## Player record fields

Each player has: canonical ID, name, aliases, birth date, nationality, positions, foot, height, market value, current club, source IDs (StatsBomb / FBref / Understat / Transfermarkt), all clubs and competitions seen, and an array of season stats objects.

## Match record fields

Each match has: canonical ID, competition, season, date, home/away teams, score, winner, stadium, referee, home/away xG, shots, shots on target, yellow/red cards, and source ID mappings.

## How to run

```bash
cd soccer-data-pipeline
pip install -r requirements.txt
python run_pipeline.py
```

Run specific steps only:
```bash
python run_pipeline.py --steps 1,3,4   # StatsBomb + Understat + Football-Data (fast)
python run_pipeline.py --from 6        # Rebuild merged files after new sources added
```

## How to query

```bash
python scripts/query.py player "Messi" --full
python scripts/query.py top-scorers --competition "FIFA World Cup"
python scripts/query.py h2h "Argentina" "France"
python scripts/query.py player-history "Haaland" --out haaland.json
```

## Wiki data tables (competition × season)

The NDJSON files stay the source of truth under `soccer-data-pipeline/data/`. **Readable tables** in the wiki are generated under [`wiki/interests/soccer/data/tournaments/`](../data/tournaments/) — one markdown file per league season (`premier-league-2017-18.md`, etc.) or men's finals year (`world-cup-2018.md`), with **standings** for leagues (from match results) and full **match lists** for World Cups.

- **`matches.ndjson`** — Built with `python3 build_matches.py` (all cached **Football-Data.co.uk** CSVs → canonical rows) then `python3 build_matches_statsbomb.py` (merges **2018** World Cup and other StatsBomb-sourced fixtures without overwriting fduk IDs). CSV reads use **`utf-8-sig`** so UTF-8 BOM headers (e.g. `\ufeffDiv`) do not zero out a season.
- **`world_cup_supplement.ndjson`** — optional; built from [openfootball/worldcup.json](https://github.com/openfootball/worldcup.json) (CC0) via `scripts/build_world_cup_supplement.py`. Supplies **1990, 1994, 1998, 2002, 2006, 2010, 2014, 2022, 2026** so they merge into the same generator. **2026** rows are a community schedule template (placeholders like `1A` in the knockouts); treat as illustrative until FIFA’s official draw and results exist.

- **`euro_supplement.ndjson`** — optional; built from [openfootball/euro.json](https://github.com/openfootball/euro.json) (CC0) via `scripts/build_euro_supplement.py`. Supplies **2020** (matches dated 2021), **2024**, and **2028** (may be provisional). Older European Championships (**1960–2016**) are not in `euro.json`; they could be added later from [openfootball/euro](https://github.com/openfootball/euro) text exports or another source.

```bash
cd soccer-data-pipeline
python3 scripts/fetch_missing_csvs.py   # download missing season/league CSVs into data/raw/football_data/
python3 build_matches.py
python3 build_matches_statsbomb.py
python3 scripts/build_world_cup_supplement.py   # optional: openfootball → world_cup_supplement.ndjson
python3 scripts/build_euro_supplement.py          # optional: openfootball → euro_supplement.ndjson
python3 scripts/generate_wiki_tables.py
```

- **Catalog:** [Soccer data tables index](../data/_index.md) — links to every generated page.
- **Not generated yet:** per-season top scorers in the wiki (would need goal counts per player from events or enriched appearances; current `appearances.ndjson` is lineup-based).

## Analysis report alignment (`docs/reports/world-cup-2026-analysis`)

Human-readable tournament tables under [`wiki/interests/soccer/data/tournaments/`](../data/tournaments/) (e.g. [UEFA Euro 2024](../data/tournaments/uefa-euro-2024.md)) and the matching rows in **`euro_supplement.ndjson`** / **`world_cup_supplement.ndjson`** are the **canonical** match facts for those competitions. The static HTML report embeds short knockout blurbs and schedule dates; those strings should stay consistent with the wiki markdown + NDJSON. Do **not** hand-edit supplement NDJSON for one-off score fixes — regenerate from openfootball scripts — but **do** fix drift in `report_template.html` when the wiki tables were already correct.

## Why the data matters for the wiki

This dataset lets the LLM answer detailed questions from the wiki such as:
- "What was the Premier League table in 2017/18?" ([season page](../data/tournaments/premier-league-2017-18.md); [catalog](../data/_index.md))
- "List every match in the 2018 World Cup from the dataset" ([World Cup page](../data/tournaments/world-cup-2018.md))
- "Euro 2024 bracket from the wiki" ([UEFA European Championship (2024)](../data/tournaments/uefa-euro-2024.md))
- "What is Barcelona's record vs Real Madrid over seasons we have in Football-Data?" (query `matches.ndjson` or browse [La Liga season files](../data/tournaments/) matching `la-liga-*.md`)

## Related pages

- [Soccer data tables (index)](../data/_index.md)
- [FIFA World Cup](../competitions/fifa-world-cup.md)
- [UEFA Champions League](../competitions/uefa-champions-league.md)
- [Lionel Messi](../players/lionel-messi.md)
- [Cristiano Ronaldo](../players/cristiano-ronaldo.md)

## Sources

- `soccer-data-pipeline/` (local project)
- [StatsBomb Open Data](https://github.com/statsbomb/open-data)
- [openfootball/worldcup.json](https://github.com/openfootball/worldcup.json) (supplemental WC schedules/results for wiki tables)
- [soccerdata library](https://soccerdata.readthedocs.io)
- [understatapi](https://github.com/collinb9/understatAPI)
- [Football-Data.co.uk](https://www.football-data.co.uk)
