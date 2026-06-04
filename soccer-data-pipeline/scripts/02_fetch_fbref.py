"""
02_fetch_fbref.py
─────────────────
Fetches player season stats from FBref.com via the soccerdata library.
Covers the top 5 European leagues (EPL, La Liga, Bundesliga, Serie A, Ligue 1)
plus Champions League for seasons 2017–2025.

Stats pulled per player per season:
  • Standard: goals, assists, xG, xAG, npxG, minutes played
  • Shooting: shots, shots on target, shot-creating actions
  • Passing: key passes, progressive passes, pass completion %
  • Defense: tackles, interceptions, blocks, clearances
  • Possession: progressive carries, touches, dribbles

Outputs (written to ../data/):
  • players_fbref.ndjson     — one record per player-season

Run: python scripts/02_fetch_fbref.py
"""

import json
import time
import warnings
from pathlib import Path

import pandas as pd
import soccerdata as sd
from tqdm import tqdm

warnings.filterwarnings("ignore")

# ── Paths ─────────────────────────────────────────────────────────────────────
SCRIPT_DIR = Path(__file__).parent
DATA_DIR   = SCRIPT_DIR.parent / "data"
DATA_DIR.mkdir(exist_ok=True)

# ── Target leagues + seasons ──────────────────────────────────────────────────
# soccerdata uses "ENG-Premier League", "ESP-La Liga", etc.
LEAGUES = [
    "ENG-Premier League",
    "ESP-La Liga",
    "GER-Bundesliga",
    "ITA-Serie A",
    "FRA-Ligue 1",
    "INT-Champions League",
]

# Seasons available on FBref (format: "YYYY-YYYY")
SEASONS = [
    "2017-2018",
    "2018-2019",
    "2019-2020",
    "2020-2021",
    "2021-2022",
    "2022-2023",
    "2023-2024",
    "2024-2025",
]

# Stat tables to pull from FBref
STAT_TYPES = [
    "standard",   # Goals, assists, xG, xAG, minutes
    "shooting",   # Shots, SoT, npxG
    "passing",    # Key passes, progressive passes
    "defense",    # Tackles, interceptions, clearances
    "possession", # Touches, carries, dribbles
    "misc",       # Cards, fouls, aerials
]


def fetch_league_season(fbref: sd.FBref, league: str, season: str) -> pd.DataFrame | None:
    """Pull all stat tables for one league+season and merge into a single DataFrame."""
    frames = []
    for stat in STAT_TYPES:
        try:
            df = fbref.read_player_season_stats(stat_type=stat)
            frames.append(df)
            time.sleep(4)  # FBref rate-limit: be respectful
        except Exception as e:
            print(f"    ⚠  {stat} failed for {league} {season}: {e}")

    if not frames:
        return None

    # Merge all stat tables on player index
    merged = frames[0]
    for df in frames[1:]:
        try:
            merged = merged.join(df, how="outer", rsuffix="_dup")
            # Drop duplicate columns
            dup_cols = [c for c in merged.columns if c.endswith("_dup")]
            merged.drop(columns=dup_cols, inplace=True)
        except Exception:
            pass

    merged = merged.reset_index()
    merged["league"]  = league
    merged["season"]  = season
    merged["source"]  = "fbref"
    return merged


def df_to_records(df: pd.DataFrame, league: str, season: str) -> list:
    """Convert a merged DataFrame to clean dicts."""
    records = []
    for _, row in df.iterrows():
        rec = {k: (None if pd.isna(v) else v)
               for k, v in row.items()
               if not isinstance(v, (dict, list))}
        rec["league"]  = league
        rec["season"]  = season
        rec["source"]  = "fbref"
        records.append(rec)
    return records


def save_ndjson(records: list, path: Path):
    with open(path, "w", encoding="utf-8") as f:
        for rec in records:
            f.write(json.dumps(rec, default=str) + "\n")
    print(f"  ✓ Saved {len(records):,} rows → {path.name}")


def main():
    print("═══════════════════════════════════════════")
    print("  FBref Player Season Stats — Full Fetch")
    print("  (This will take 20-60 min due to rate limits)")
    print("═══════════════════════════════════════════\n")

    all_records = []

    for league in LEAGUES:
        for season in tqdm(SEASONS, desc=league):
            try:
                fbref = sd.FBref(leagues=league, seasons=season)
                df = fetch_league_season(fbref, league, season)
                if df is not None:
                    records = df_to_records(df, league, season)
                    all_records.extend(records)
                    print(f"  ✓ {league} {season}: {len(records):,} player-season rows")
            except Exception as e:
                print(f"  ✗ {league} {season}: {e}")
            time.sleep(5)  # Between seasons

    out = DATA_DIR / "players_fbref.ndjson"
    save_ndjson(all_records, out)

    print(f"\n{'═'*43}")
    print(f"  Done! {len(all_records):,} total player-season records")
    print(f"{'═'*43}")


if __name__ == "__main__":
    main()
