"""
04_fetch_football_data_uk.py
────────────────────────────
Downloads free match result CSVs from Football-Data.co.uk.
Data is open, no auth needed — just direct CSV URLs.

Coverage: EPL, La Liga, Bundesliga, Serie A, Ligue 1
          Seasons 1993/94 – 2025/26 (aligned with `build_matches.py` / fetch_missing_csvs)

Each CSV row = one match with result, odds, and basic stats.

Outputs (../data/):
  • matches_footballdata.ndjson

Run: python scripts/04_fetch_football_data_uk.py
"""

import csv
import io
import json
import time
from pathlib import Path

import requests
from tqdm import tqdm

# ── Paths ─────────────────────────────────────────────────────────────────────
SCRIPT_DIR = Path(__file__).parent
DATA_DIR   = SCRIPT_DIR.parent / "data"
DATA_DIR.mkdir(exist_ok=True)

# Football-Data.co.uk league codes
LEAGUE_CODES = {
    "EPL":          "E0",   # England Premier League
    "Championship": "E1",
    "La_Liga":      "SP1",
    "Bundesliga":   "D1",
    "Serie_A":      "I1",
    "Ligue_1":      "F1",
    "Eredivisie":   "N1",
    "Primera":      "SP1",
}

# YYZZ folder codes on football-data.co.uk (1993/94 … 2025/26)
SEASON_CODES = [
    f"{y % 100:02d}{(y + 1) % 100:02d}"
    for y in range(1993, 2026)
]

BASE_URL = "https://www.football-data.co.uk/mmz4281/{season}/{league}.csv"


def fetch_csv(url: str) -> list[dict]:
    """Download a CSV and return as list of dicts. Returns [] on failure."""
    try:
        r = requests.get(url, timeout=20)
        r.raise_for_status()
        text = r.content.decode("utf-8", errors="replace")
        reader = csv.DictReader(io.StringIO(text))
        return [row for row in reader if row.get("HomeTeam")]
    except Exception as e:
        return []


def main():
    print("═══════════════════════════════════════════")
    print("  Football-Data.co.uk — Match Results")
    print("═══════════════════════════════════════════\n")

    all_records = []

    for league_name, code in LEAGUE_CODES.items():
        for season in tqdm(SEASON_CODES, desc=league_name):
            url = BASE_URL.format(season=season, league=code)
            rows = fetch_csv(url)
            yy, zz = int(season[:2]), int(season[2:])
            y_start = 1900 + yy if yy >= 60 else 2000 + yy
            season_label = f"{y_start}/{(y_start + 1) % 100:02d}"

            for row in rows:
                # Standardise key fields
                record = {
                    "source":       "football-data.co.uk",
                    "league":       league_name,
                    "season":       season_label,
                    "date":         row.get("Date", ""),
                    "home_team":    row.get("HomeTeam", ""),
                    "away_team":    row.get("AwayTeam", ""),
                    "fthg":         _int(row.get("FTHG")),   # Full-time home goals
                    "ftag":         _int(row.get("FTAG")),   # Full-time away goals
                    "ftr":          row.get("FTR", ""),      # H/D/A
                    "hthg":         _int(row.get("HTHG")),   # Half-time home goals
                    "htag":         _int(row.get("HTAG")),   # Half-time away goals
                    "htr":          row.get("HTR", ""),
                    "hs":           _int(row.get("HS")),     # Home shots
                    "as_":          _int(row.get("AS")),     # Away shots
                    "hst":          _int(row.get("HST")),    # Home shots on target
                    "ast":          _int(row.get("AST")),    # Away shots on target
                    "hf":           _int(row.get("HF")),     # Home fouls
                    "af":           _int(row.get("AF")),
                    "hc":           _int(row.get("HC")),     # Home corners
                    "ac":           _int(row.get("AC")),
                    "hy":           _int(row.get("HY")),     # Home yellow cards
                    "ay":           _int(row.get("AY")),
                    "hr":           _int(row.get("HR")),     # Home red cards
                    "ar":           _int(row.get("AR")),
                    # Odds (B365 as primary)
                    "b365h":        _float(row.get("B365H")),
                    "b365d":        _float(row.get("B365D")),
                    "b365a":        _float(row.get("B365A")),
                }
                all_records.append(record)

            if rows:
                print(f"  ✓ {league_name} {season_label}: {len(rows)} matches")
            time.sleep(0.5)  # Be polite

    out = DATA_DIR / "matches_footballdata.ndjson"
    with open(out, "w") as f:
        for r in all_records:
            f.write(json.dumps(r) + "\n")

    print(f"\n{'═'*43}")
    print(f"  Done! {len(all_records):,} matches saved → {out.name}")
    print(f"{'═'*43}")


def _int(v):
    try:
        return int(float(v)) if v else None
    except (ValueError, TypeError):
        return None


def _float(v):
    try:
        return float(v) if v else None
    except (ValueError, TypeError):
        return None


if __name__ == "__main__":
    main()
