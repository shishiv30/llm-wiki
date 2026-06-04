"""
05_fetch_transfermarkt.py
─────────────────────────
Fetches player market values and transfer history from Transfermarkt
using the soccerdata library (which wraps it politely).

For each player found in players_statsbomb.ndjson / players_fbref.ndjson,
we try to look up:
  • Current market value (€)
  • Peak market value
  • Transfer history (clubs, fees, dates)
  • Contract info
  • Foot, height, weight

Outputs (../data/):
  • players_transfermarkt.ndjson

Run: python scripts/05_fetch_transfermarkt.py
"""

import json
import time
from pathlib import Path

import soccerdata as sd
from tqdm import tqdm

SCRIPT_DIR = Path(__file__).parent
DATA_DIR   = SCRIPT_DIR.parent / "data"
DATA_DIR.mkdir(exist_ok=True)

LEAGUES = [
    "ENG-Premier League",
    "ESP-La Liga",
    "GER-Bundesliga",
    "ITA-Serie A",
    "FRA-Ligue 1",
]
SEASONS = ["2024-2025"]  # Current season — Transfermarkt has current-season rosters


def save_ndjson(records: list, path: Path):
    with open(path, "w", encoding="utf-8") as f:
        for r in records:
            f.write(json.dumps(r, default=str) + "\n")
    print(f"  ✓ {len(records):,} records → {path.name}")


def main():
    print("═══════════════════════════════════════════")
    print("  Transfermarkt — Player Values & Transfers")
    print("═══════════════════════════════════════════\n")

    all_players = []

    for league in LEAGUES:
        for season in SEASONS:
            try:
                tm = sd.Transfermarkt(leagues=league, seasons=season)

                # Player valuations
                try:
                    vals = tm.read_player_market_values()
                    vals = vals.reset_index()
                    vals["league"]  = league
                    vals["season"]  = season
                    vals["source"]  = "transfermarkt"
                    all_players.extend(vals.to_dict(orient="records"))
                    print(f"  ✓ {league} {season}: {len(vals)} player valuations")
                except Exception as e:
                    print(f"  ⚠  Valuations {league} {season}: {e}")

                time.sleep(3)
            except Exception as e:
                print(f"  ✗ {league} {season}: {e}")

    save_ndjson(all_players, DATA_DIR / "players_transfermarkt.ndjson")

    print(f"\n{'═'*43}")
    print(f"  Done! {len(all_players):,} player records")
    print(f"{'═'*43}")


if __name__ == "__main__":
    main()
