#!/usr/bin/env python3
"""
build_matches.py — Convert football-data.co.uk slim CSVs to matches.ndjson

Scans data/raw/football_data/SSSS/*.csv, parses each match row,
and writes data/matches.ndjson (newline-delimited JSON).

Usage:
    python3 build_matches.py
"""

import csv
import json
import os
import re
from pathlib import Path

# ── League metadata ────────────────────────────────────────────────────────────
LEAGUE_NAMES = {
    "E0": "Premier League",
    "SP1": "La Liga",
    "D1": "Bundesliga",
    "I1": "Serie A",
    "F1": "Ligue 1",
}

LEAGUE_COUNTRIES = {
    "E0": "England",
    "SP1": "Spain",
    "D1": "Germany",
    "I1": "Italy",
    "F1": "France",
}

# Directory code (YYZZ on Football-Data.co.uk) → human season label "YYYY/YY"
# Covers top-five league CSVs from the site (roughly 1993/94 onward) through current season.
def _football_data_season_codes(y_first: int = 1993, y_last: int = 2025) -> dict[str, str]:
    """y_first/y_last = first calendar year of each season (e.g. 2025 → code 2526 = 2025/26)."""
    m: dict[str, str] = {}
    for y in range(y_first, y_last + 1):
        code = f"{y % 100:02d}{(y + 1) % 100:02d}"
        m[code] = f"{y}/{(y + 1) % 100:02d}"
    return m


SEASON_MAP = _football_data_season_codes(1993, 2025)


def slugify(name: str) -> str:
    """Convert a team name to a URL-safe slug."""
    s = name.lower()
    s = re.sub(r"[^a-z0-9]+", "_", s)
    s = s.strip("_")
    return s


def parse_date(raw: str) -> str:
    """Convert DD/MM/YYYY or DD/MM/YY → YYYY-MM-DD."""
    parts = raw.strip().split("/")
    if len(parts) != 3:
        return raw.strip()
    day, month, year_s = parts[0].strip(), parts[1].strip(), parts[2].strip()
    if len(year_s) == 2:
        yi = int(year_s)
        # Football-Data uses YY; seasons span ~1993–2050 in practice
        year = 2000 + yi if yi < 50 else 1900 + yi
        year_s = str(year)
    return f"{year_s}-{month.zfill(2)}-{day.zfill(2)}"


def ftr_to_winner(ftr: str, home: str, away: str):
    """Map FTR (H/A/D) to winning team name or None."""
    if ftr == "H":
        return home
    if ftr == "A":
        return away
    return None  # Draw


def safe_int(val: str):
    try:
        return int(val)
    except (ValueError, TypeError):
        return None


def build_match_id(div: str, date_iso: str, home: str, away: str) -> str:
    return f"fduk_{div}_{date_iso}_{slugify(home)}_{slugify(away)}"


def process_csv(csv_path: Path, season_code: str) -> list:
    matches = []
    season_label = SEASON_MAP.get(season_code, season_code)

    with open(csv_path, newline="", encoding="utf-8-sig") as f:
        reader = csv.DictReader(f)
        for row in reader:
            div = row.get("Div", "").strip()
            if not div:
                continue

            date_raw = row.get("Date", "").strip()
            if not date_raw:
                continue
            date_iso = parse_date(date_raw)

            home = row.get("HomeTeam", "").strip()
            away = row.get("AwayTeam", "").strip()
            if not home or not away:
                continue

            fthg = safe_int(row.get("FTHG", ""))
            ftag = safe_int(row.get("FTAG", ""))
            ftr = row.get("FTR", "").strip()

            match = {
                "id": build_match_id(div, date_iso, home, away),
                "source": "football-data.co.uk",
                "competition": LEAGUE_NAMES.get(div, div),
                "competition_code": div,
                "country": LEAGUE_COUNTRIES.get(div, ""),
                "season": season_label,
                "date": date_iso,
                "home_team": home,
                "away_team": away,
                "home_score": fthg,
                "away_score": ftag,
                "result": ftr if ftr in ("H", "A", "D") else None,
                "winner": ftr_to_winner(ftr, home, away),
                "home_shots": safe_int(row.get("HS", "")),
                "away_shots": safe_int(row.get("AS", "")),
                "home_shots_on_target": safe_int(row.get("HST", "")),
                "away_shots_on_target": safe_int(row.get("AST", "")),
            }
            matches.append(match)

    return matches


def main():
    script_dir = Path(__file__).parent
    raw_root = script_dir / "data" / "raw" / "football_data"
    out_path = script_dir / "data" / "matches.ndjson"

    all_matches = []

    if not raw_root.exists():
        print(f"ERROR: raw data directory not found: {raw_root}")
        return

    # Walk season directories in sorted order (oldest first)
    season_dirs = sorted(raw_root.iterdir(), key=lambda p: p.name)
    for season_dir in season_dirs:
        if not season_dir.is_dir():
            continue
        season_code = season_dir.name
        if season_code not in SEASON_MAP:
            print(f"  Skipping unknown season dir: {season_code}")
            continue

        csv_files = sorted(season_dir.glob("*.csv"))
        for csv_file in csv_files:
            matches = process_csv(csv_file, season_code)
            print(f"  {season_code}/{csv_file.name}: {len(matches)} matches")
            all_matches.extend(matches)

    # Sort all matches by date, then league
    all_matches.sort(key=lambda m: (m["date"], m["competition_code"]))

    # Deduplicate by id (keep last seen, to let newer fetches overwrite older)
    seen = {}
    for m in all_matches:
        seen[m["id"]] = m
    deduped = list(seen.values())
    deduped.sort(key=lambda m: (m["date"], m["competition_code"]))

    out_path.parent.mkdir(parents=True, exist_ok=True)
    with open(out_path, "w", encoding="utf-8") as f:
        for m in deduped:
            f.write(json.dumps(m, ensure_ascii=False) + "\n")

    print(f"\nWrote {len(deduped)} matches → {out_path}")


if __name__ == "__main__":
    main()
