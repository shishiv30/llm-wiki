"""
03_fetch_understat.py
─────────────────────
Fetches xG / xA stats from Understat.com using the understatAPI library.
Understat covers 6 leagues: EPL, La Liga, Bundesliga, Serie A, Ligue 1,
Russian Premier League — from 2014/15 onwards.

Outputs (written to ../data/):
  • players_understat.ndjson   — player season xG/xA stats
  • matches_understat.ndjson   — match-level xG results

Run: python scripts/03_fetch_understat.py
"""

import asyncio
import json
import time
from pathlib import Path

import pandas as pd
from understatapi import UnderstatClient
from tqdm import tqdm

# ── Paths ─────────────────────────────────────────────────────────────────────
SCRIPT_DIR = Path(__file__).parent
DATA_DIR   = SCRIPT_DIR.parent / "data"
DATA_DIR.mkdir(exist_ok=True)

# Understat league slugs + years to fetch
LEAGUES = ["EPL", "La_liga", "Bundesliga", "Serie_A", "Ligue_1", "RFPL"]
SEASONS = list(range(2017, 2025))  # 2017 = 2017/18, …, 2024 = 2024/25


def save_ndjson(records: list, path: Path):
    with open(path, "w", encoding="utf-8") as f:
        for r in records:
            f.write(json.dumps(r, default=str) + "\n")
    print(f"  ✓ {len(records):,} records → {path.name}")


async def fetch_all():
    all_player_seasons = []
    all_matches        = []

    async with UnderstatClient() as client:
        for league in LEAGUES:
            for year in tqdm(SEASONS, desc=league):
                # ── Matches ──────────────────────────────────────────────────
                try:
                    league_data = await client.league(league=league).get_match_data(season=str(year))
                    for m in league_data:
                        m["league"]  = league
                        m["season"]  = f"{year}/{str(year+1)[-2:]}"
                        m["source"]  = "understat"
                        all_matches.append(m)
                    await asyncio.sleep(1)
                except Exception as e:
                    print(f"  ⚠  Matches {league} {year}: {e}")

                # ── Player stats ─────────────────────────────────────────────
                try:
                    players = await client.league(league=league).get_player_data(season=str(year))
                    for p in players:
                        p["league"] = league
                        p["season"] = f"{year}/{str(year+1)[-2:]}"
                        p["source"] = "understat"
                        all_player_seasons.append(p)
                    await asyncio.sleep(1)
                except Exception as e:
                    print(f"  ⚠  Players {league} {year}: {e}")

    return all_player_seasons, all_matches


def main():
    print("═══════════════════════════════════════════")
    print("  Understat xG Stats — Full Fetch")
    print("═══════════════════════════════════════════\n")

    player_seasons, matches = asyncio.run(fetch_all())

    save_ndjson(player_seasons, DATA_DIR / "players_understat.ndjson")
    save_ndjson(matches,        DATA_DIR / "matches_understat.ndjson")

    print(f"\n{'═'*43}")
    print(f"  Done! {len(player_seasons):,} player-seasons | {len(matches):,} matches")
    print(f"{'═'*43}")


if __name__ == "__main__":
    main()
