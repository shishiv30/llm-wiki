# Soccer Data Pipeline

Fetches, merges, and links football data from multiple free/open-source sources
into three canonical JSON files:

| File | Contents |
|------|----------|
| `data/players.ndjson` | ~50,000+ unique players with bio, career stats, market values |
| `data/matches.ndjson` | ~30,000+ matches across all competitions 2017–2025 |
| `data/appearances.ndjson` | Player × match appearances with goals, assists, cards |

---

## Data Sources

| Source | What it provides | Library |
|--------|-----------------|---------|
| **StatsBomb Open Data** | Champions League (18 seasons), World Cup 2018 & 2022, Euro 2020 & 2024 — full event-level data, lineups, player bios | `statsbombpy` (free, no auth) |
| **FBref** | Player season stats for top 5 leagues + UCL 2017–2025: goals, assists, xG, xAG, tackles, progressive carries | `soccerdata` |
| **Understat** | xG/xA for every shot in EPL, La Liga, Bundesliga, Serie A, Ligue 1 2014–2025 | `understatapi` |
| **Football-Data.co.uk** | Match results + shot/card counts for top 5 leagues 2016–2025 (free CSV downloads) | `requests` |
| **Transfermarkt** | Market values, transfer history, contract info, height/foot for current squads | `soccerdata` |

---

## Setup

```bash
# 1. Install Python dependencies
pip install -r requirements.txt

# 2. (Optional) WhoScored / Sofascore via soccerdata requires Playwright
#    Only needed if you add those sources later:
# playwright install chromium

# 3. Run the full pipeline
python run_pipeline.py

# Or run specific steps only
python run_pipeline.py --steps 1,3,4     # StatsBomb + Understat + Football-Data only
python run_pipeline.py --from 6          # Rebuild merged files only
python run_pipeline.py --force           # Force re-fetch everything
```

**Estimated runtime:**

| Step | Script | Time |
|------|--------|------|
| 1 | `01_fetch_statsbomb.py` | ~20 min |
| 2 | `02_fetch_fbref.py` | ~60 min (rate-limited) |
| 3 | `03_fetch_understat.py` | ~10 min |
| 4 | `04_fetch_football_data_uk.py` | ~5 min |
| 5 | `05_fetch_transfermarkt.py` | ~15 min |
| 6 | `06_build_players.py` | ~2 min |
| 7 | `07_build_matches.py` | ~2 min |
| 8 | `08_link_players_matches.py` | ~2 min |

---

## Competitions Covered

### Knockout / International
- **FIFA World Cup** — 2018 Russia, 2022 Qatar
- **UEFA Euro** — Euro 2020 (played 2021), Euro 2024
- **UEFA Champions League** — 18 seasons (2003/04 through 2020/21) via StatsBomb free data

### Top 5 Leagues (via FBref + Football-Data.co.uk + Understat)
- **Premier League** — 2016/17 through 2024/25
- **La Liga** — 2016/17 through 2024/25
- **Bundesliga** — 2016/17 through 2024/25
- **Serie A** — 2016/17 through 2024/25
- **Ligue 1** — 2016/17 through 2024/25

---

## Querying the Data

```bash
# Find a player
python scripts/query.py player "Messi" --full
python scripts/query.py player "Haaland"

# Browse matches
python scripts/query.py matches --competition "Champions League" --season "2021"
python scripts/query.py matches --team "Manchester City" --limit 50

# Top scorers in a competition
python scripts/query.py top-scorers --competition "FIFA World Cup"
python scripts/query.py top-scorers --competition "Champions League" --limit 30

# Head-to-head record
python scripts/query.py h2h "Barcelona" "Real Madrid"
python scripts/query.py h2h "Argentina" "France"

# Export a player's full match history
python scripts/query.py player-history "Cristiano Ronaldo" --out ronaldo_history.json
```

---

## Output File Schemas

### `players.ndjson` — one JSON object per line

```json
{
  "id": "sb_5503",
  "name": "Lionel Messi",
  "birth_date": "1987-06-24",
  "nationality": "Argentina",
  "positions": ["Right Wing", "Second Striker"],
  "foot": "left",
  "height_cm": 170,
  "market_value": 15000000,
  "current_club": "Inter Miami",
  "source_ids": {
    "statsbomb_id": "5503",
    "fbref_id": "d70ce98e",
    "understat_id": "2097",
    "transfermarkt_id": "28003"
  },
  "teams_seen": ["Argentina", "FC Barcelona", "PSG", "Inter Miami"],
  "comps_seen": ["World Cup 2022", "UCL 2020/21"],
  "career_summary": {
    "total_appearances": 87,
    "total_goals": 72,
    "total_assists": 38,
    "competitions": ["Champions League", "FIFA World Cup", "UEFA Euro"]
  },
  "season_stats": [
    {
      "season": "2023-2024",
      "league": "MLS",
      "team": "Inter Miami",
      "source": "fbref",
      "goals": 11, "assists": 12, "xg": 9.8, "xag": 8.5,
      "minutes": 1600
    }
  ]
}
```

### `matches.ndjson` — one JSON object per line

```json
{
  "id": "sb_3788741",
  "competition": "FIFA World Cup",
  "season": "2022",
  "date": "2022-12-18",
  "home_team": "Argentina",
  "away_team": "France",
  "home_score": 3, "away_score": 3,
  "winner": "Argentina",
  "stadium": "Lusail Stadium",
  "referee": "Szymon Marciniak",
  "home_xg": 2.71, "away_xg": 2.03,
  "home_shots": 14, "away_shots": 9
}
```

### `appearances.ndjson` — one JSON object per line

```json
{
  "player_id": "sb_5503",
  "match_id": "sb_3788741",
  "player_name": "Lionel Messi",
  "team": "Argentina",
  "competition": "FIFA World Cup",
  "date": "2022-12-18",
  "goals": 2, "assists": 0,
  "yellow_cards": 0, "red_cards": 0
}
```

---

## Adding More Sources Later

The pipeline is modular. To add a new source:
1. Write `scripts/09_fetch_<source>.py` following the same output convention
2. Add a merge step in `06_build_players.py` or `07_build_matches.py`
3. Add the step to `run_pipeline.py`

Good candidates to add:
- **API-Football** (api-football.com) — free tier, 100 req/day, current season data
- **Sofascore** — via `soccerdata`, richer lineup/rating data
- **WhoScored** — player ratings, via `soccerdata` + Playwright
- **FotMob** — real-time via `soccerdata`
