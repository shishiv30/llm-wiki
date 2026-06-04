#!/usr/bin/env python3
"""
fetch_all.py  —  Zero-dependency soccer data pipeline
=====================================================
Fetches data from:
  1. StatsBomb Open Data (GitHub) — international + UCL matches, lineups, player bios
  2. Football-Data.co.uk         — top-5-league match results, 2016/17 – 2024/25

Writes three canonical NDJSON files:
  data/players.ndjson      — unique players with bio + career stats
  data/matches.ndjson      — all matches with scores, xG, shots, cards
  data/appearances.ndjson  — player × match cross-reference

Requirements: Python 3.8+, standard library only (no pip).
Usage:
    python scripts/fetch_all.py                   # full pipeline
    python scripts/fetch_all.py --steps sb        # StatsBomb only
    python scripts/fetch_all.py --steps fduk      # Football-Data.co.uk only
    python scripts/fetch_all.py --steps build     # rebuild NDJSON from cached raw
    python scripts/fetch_all.py --force           # re-download even if cached
"""

import argparse
import csv
import gzip
import hashlib
import io
import json
import os
import re
import sys
import time
import urllib.error
import urllib.request
from collections import defaultdict
from datetime import datetime
from pathlib import Path
from typing import Any, Dict, List, Optional, Set, Tuple

# ---------------------------------------------------------------------------
# Paths
# ---------------------------------------------------------------------------
ROOT = Path(__file__).resolve().parent.parent          # soccer-data-pipeline/
DATA = ROOT / "data"
RAW  = DATA / "raw"

RAW_SB_MATCHES  = RAW / "matches"       # raw/matches/{comp_id}/{season_id}.json
RAW_SB_LINEUPS  = RAW / "lineups"       # raw/lineups/{match_id}.json
RAW_SB_EVENTS   = RAW / "events"        # raw/events/{match_id}.json  (optional)
RAW_FDUK        = RAW / "football_data" # raw/football_data/{season}/{league}.csv

for d in [RAW_SB_MATCHES, RAW_SB_LINEUPS, RAW_SB_EVENTS, RAW_FDUK]:
    d.mkdir(parents=True, exist_ok=True)

OUT_PLAYERS     = DATA / "players.ndjson"
OUT_MATCHES     = DATA / "matches.ndjson"
OUT_APPEARANCES = DATA / "appearances.ndjson"

# ---------------------------------------------------------------------------
# StatsBomb configuration
# ---------------------------------------------------------------------------
SB_RAW_BASE = "https://raw.githubusercontent.com/statsbomb/open-data/master/data"

# Competitions we care about: (comp_id, season_id, label)
SB_COMPETITIONS = [
    # International tournaments
    (43, 106, "FIFA World Cup 2022"),
    (43,   3, "FIFA World Cup 2018"),
    (55, 282, "UEFA Euro 2024"),
    (55,  43, "UEFA Euro 2020"),
    (223,282, "Copa América 2024"),
    # UEFA Champions League (free StatsBomb seasons)
    (16,   4, "UCL 2004/05"),
    (16,   1, "UCL 2005/06"),
    (16,   2, "UCL 2006/07"),
    (16,  27, "UCL 2007/08"),
    (16,  26, "UCL 2008/09"),
    (16,  25, "UCL 2009/10"),
    (16,  24, "UCL 2010/11"),
    (16,  23, "UCL 2011/12"),
    (16,  22, "UCL 2012/13"),
    (16,  21, "UCL 2013/14"),
    (16,  41, "UCL 2014/15"),
    (16,  39, "UCL 2015/16"),
    (16,  37, "UCL 2016/17"),
    (16,  44, "UCL 2017/18"),
    (16,  76, "UCL 2018/19"),
    (16,  90, "UCL 2019/20"),
    (16,  43, "UCL 2020/21"),
    # La Liga sample
    (11,  90, "La Liga 2020/21"),
    (11,  42, "La Liga 2019/20"),
    # Ligue 1 sample
    (7,   27, "Ligue 1 2015/16"),
    # Bundesliga sample
    (9,   27, "Bundesliga 2015/16"),
]

# ---------------------------------------------------------------------------
# Football-Data.co.uk configuration
# ---------------------------------------------------------------------------
FDUK_BASE = "https://www.football-data.co.uk/mmz4281"
FDUK_LEAGUES = {
    "E0":  "Premier League",
    "SP1": "La Liga",
    "D1":  "Bundesliga",
    "I1":  "Serie A",
    "F1":  "Ligue 1",
}
def _fduk_season_codes(y_first: int = 1993, y_last: int = 2025) -> list[str]:
    """YYZZ folder codes used by football-data.co.uk (same as build_matches SEASON_MAP)."""
    return [f"{y % 100:02d}{(y + 1) % 100:02d}" for y in range(y_first, y_last + 1)]


FDUK_SEASONS = _fduk_season_codes(1993, 2025)

# ---------------------------------------------------------------------------
# HTTP helpers
# ---------------------------------------------------------------------------

def _fetch_url(url: str, retries: int = 3, delay: float = 1.5) -> bytes:
    """Download URL with retries. Returns raw bytes."""
    headers = {
        "User-Agent": (
            "Mozilla/5.0 (compatible; soccer-data-pipeline/1.0; "
            "+https://github.com/local/soccer-data-pipeline)"
        ),
        "Accept-Encoding": "gzip, deflate",
        "Accept": "*/*",
    }
    req = urllib.request.Request(url, headers=headers)
    last_err: Optional[Exception] = None
    for attempt in range(retries):
        try:
            with urllib.request.urlopen(req, timeout=30) as resp:
                raw = resp.read()
                # Handle transparent gzip
                if resp.info().get("Content-Encoding") == "gzip" or url.endswith(".gz"):
                    raw = gzip.decompress(raw)
                return raw
        except urllib.error.HTTPError as e:
            if e.code == 404:
                raise  # Don't retry 404s
            last_err = e
        except Exception as e:
            last_err = e
        if attempt < retries - 1:
            time.sleep(delay * (attempt + 1))
    raise RuntimeError(f"Failed to fetch {url} after {retries} attempts: {last_err}")


def fetch_json(url: str, cache_path: Optional[Path] = None, force: bool = False) -> Any:
    """Fetch JSON, using cache_path if provided."""
    if cache_path and cache_path.exists() and not force:
        return json.loads(cache_path.read_text(encoding="utf-8"))
    print(f"  GET {url}")
    raw = _fetch_url(url)
    data = json.loads(raw.decode("utf-8"))
    if cache_path:
        cache_path.parent.mkdir(parents=True, exist_ok=True)
        cache_path.write_text(json.dumps(data, ensure_ascii=False), encoding="utf-8")
    return data


def fetch_csv_text(url: str, cache_path: Optional[Path] = None, force: bool = False) -> str:
    """Fetch CSV as text, using cache_path if provided."""
    if cache_path and cache_path.exists() and not force:
        return cache_path.read_text(encoding="utf-8", errors="replace")
    print(f"  GET {url}")
    raw = _fetch_url(url)
    text = raw.decode("utf-8", errors="replace")
    if cache_path:
        cache_path.parent.mkdir(parents=True, exist_ok=True)
        cache_path.write_text(text, encoding="utf-8")
    return text


# ---------------------------------------------------------------------------
# StatsBomb fetcher
# ---------------------------------------------------------------------------

def fetch_statsbomb(force: bool = False) -> None:
    """Download match lists + lineups for all configured SB competitions."""
    print("\n=== StatsBomb Open Data ===")
    total_matches = 0
    total_lineups = 0

    for comp_id, season_id, label in SB_COMPETITIONS:
        # 1. Fetch match list for this competition/season
        match_url = f"{SB_RAW_BASE}/matches/{comp_id}/{season_id}.json"
        match_cache = RAW_SB_MATCHES / str(comp_id) / f"{season_id}.json"

        try:
            matches = fetch_json(match_url, match_cache, force=force)
        except Exception as e:
            print(f"  SKIP {label}: {e}")
            continue

        print(f"  {label}: {len(matches)} matches")
        total_matches += len(matches)

        # 2. Fetch lineups for each match
        for match in matches:
            match_id = match.get("match_id")
            if not match_id:
                continue
            lineup_url = f"{SB_RAW_BASE}/lineups/{match_id}.json"
            lineup_cache = RAW_SB_LINEUPS / f"{match_id}.json"
            if lineup_cache.exists() and not force:
                continue
            try:
                fetch_json(lineup_url, lineup_cache, force=force)
                total_lineups += 1
                # Be polite to GitHub
                time.sleep(0.05)
            except Exception as e:
                print(f"    WARN lineup {match_id}: {e}")

    print(f"StatsBomb done: {total_matches} matches, {total_lineups} lineup files fetched")


# ---------------------------------------------------------------------------
# Football-Data.co.uk fetcher
# ---------------------------------------------------------------------------

def fetch_football_data_uk(force: bool = False) -> None:
    """Download match CSV files for all configured leagues/seasons."""
    print("\n=== Football-Data.co.uk ===")
    ok = 0
    skip = 0

    for season in FDUK_SEASONS:
        for league_code in FDUK_LEAGUES:
            url = f"{FDUK_BASE}/{season}/{league_code}.csv"
            cache = RAW_FDUK / season / f"{league_code}.csv"
            if cache.exists() and not force:
                skip += 1
                continue
            try:
                fetch_csv_text(url, cache, force=force)
                ok += 1
                time.sleep(0.3)   # rate limit
            except urllib.error.HTTPError as e:
                if e.code == 404:
                    print(f"  NOT FOUND {season}/{league_code}")
                else:
                    print(f"  ERROR {season}/{league_code}: {e}")
            except Exception as e:
                print(f"  ERROR {season}/{league_code}: {e}")

    print(f"Football-Data done: {ok} downloaded, {skip} cached")


# ---------------------------------------------------------------------------
# Builder helpers
# ---------------------------------------------------------------------------

def _safe_int(val: Any, default: int = 0) -> int:
    try:
        return int(float(str(val).strip()))
    except Exception:
        return default


def _safe_float(val: Any, default: Optional[float] = None) -> Optional[float]:
    try:
        v = float(str(val).strip())
        return v if v == v else default  # NaN check
    except Exception:
        return default


def _norm_date(raw: str) -> str:
    """Try to normalise a date string to YYYY-MM-DD."""
    raw = raw.strip()
    for fmt in ("%d/%m/%Y", "%Y-%m-%d", "%d-%m-%Y", "%m/%d/%Y"):
        try:
            return datetime.strptime(raw, fmt).strftime("%Y-%m-%d")
        except ValueError:
            pass
    return raw


def _canonical_team(name: str) -> str:
    """Light normalisation of team names."""
    name = name.strip()
    aliases = {
        "Man United": "Manchester United",
        "Man City": "Manchester City",
        "Wolves": "Wolverhampton Wanderers",
        "Spurs": "Tottenham Hotspur",
        "Leicester": "Leicester City",
        "Leeds": "Leeds United",
        "Brighton": "Brighton & Hove Albion",
        "Newcastle": "Newcastle United",
        "West Ham": "West Ham United",
        "Nott'm Forest": "Nottingham Forest",
        "Nottm Forest": "Nottingham Forest",
    }
    return aliases.get(name, name)


# ---------------------------------------------------------------------------
# Build matches.ndjson from StatsBomb
# ---------------------------------------------------------------------------

def _build_sb_matches() -> List[Dict]:
    """Read all cached StatsBomb match files, return list of canonical match dicts."""
    matches: List[Dict] = []
    seen: Set[str] = set()

    for comp_id_dir in sorted(RAW_SB_MATCHES.iterdir()):
        if not comp_id_dir.is_dir():
            continue
        for season_file in sorted(comp_id_dir.iterdir()):
            if not season_file.suffix == ".json":
                continue
            try:
                raw_matches = json.loads(season_file.read_text(encoding="utf-8"))
            except Exception:
                continue

            for m in raw_matches:
                mid = f"sb_{m.get('match_id', '')}"
                if mid in seen:
                    continue
                seen.add(mid)

                home = m.get("home_team", {})
                away = m.get("away_team", {})
                comp = m.get("competition", {})
                season = m.get("season", {})
                stadium = m.get("stadium", {}) or {}
                referee = m.get("referee", {}) or {}
                meta = m.get("metadata", {}) or {}

                home_xg = _safe_float(meta.get("home_team_score") or m.get("home_xg"))
                away_xg = _safe_float(meta.get("away_team_score") or m.get("away_xg"))

                # Score
                hs = _safe_int(m.get("home_score", 0))
                as_ = _safe_int(m.get("away_score", 0))
                winner = None
                if hs > as_:
                    winner = home.get("home_team_name", "")
                elif as_ > hs:
                    winner = away.get("away_team_name", "")
                else:
                    winner = "Draw"

                matches.append({
                    "id": mid,
                    "source": "statsbomb",
                    "competition": comp.get("competition_name", ""),
                    "season": season.get("season_name", ""),
                    "date": _norm_date(m.get("match_date", "")),
                    "home_team": _canonical_team(home.get("home_team_name", "")),
                    "away_team": _canonical_team(away.get("away_team_name", "")),
                    "home_score": hs,
                    "away_score": as_,
                    "winner": winner,
                    "stadium": stadium.get("name", ""),
                    "referee": referee.get("name", ""),
                    "home_xg": home_xg,
                    "away_xg": away_xg,
                    "home_shots": None,
                    "away_shots": None,
                    "home_yellow": None,
                    "away_yellow": None,
                    "home_red": None,
                    "away_red": None,
                })
    return matches


# ---------------------------------------------------------------------------
# Build matches.ndjson from Football-Data CSVs
# ---------------------------------------------------------------------------

LEAGUE_NAME_MAP = {
    "E0":  "Premier League",
    "SP1": "La Liga",
    "D1":  "Bundesliga",
    "I1":  "Serie A",
    "F1":  "Ligue 1",
}

SEASON_LABEL_MAP = {
    f"{y % 100:02d}{(y + 1) % 100:02d}": f"{y}/{(y + 1) % 100:02d}"
    for y in range(1993, 2026)
}


def _match_id_fduk(date: str, home: str, away: str, comp: str) -> str:
    raw = f"{comp}|{date}|{home}|{away}"
    return "fd_" + hashlib.md5(raw.encode()).hexdigest()[:12]


def _build_fduk_matches() -> List[Dict]:
    matches: List[Dict] = []
    seen: Set[str] = set()

    for season in FDUK_SEASONS:
        season_dir = RAW_FDUK / season
        if not season_dir.exists():
            continue
        for csv_file in sorted(season_dir.iterdir()):
            league_code = csv_file.stem
            if league_code not in LEAGUE_NAME_MAP:
                continue
            league_name = LEAGUE_NAME_MAP[league_code]
            season_label = SEASON_LABEL_MAP.get(season, season)

            try:
                text = csv_file.read_text(encoding="utf-8", errors="replace")
                reader = csv.DictReader(io.StringIO(text))
            except Exception as e:
                print(f"  WARN CSV read {csv_file}: {e}")
                continue

            for row in reader:
                if not row.get("HomeTeam") or not row.get("AwayTeam"):
                    continue
                date_raw = row.get("Date", "")
                home = _canonical_team(row.get("HomeTeam", "").strip())
                away = _canonical_team(row.get("AwayTeam", "").strip())
                if not home or not away:
                    continue

                date = _norm_date(date_raw)
                mid = _match_id_fduk(date, home, away, league_name)
                if mid in seen:
                    continue
                seen.add(mid)

                hs = _safe_int(row.get("FTHG", row.get("HG", 0)))
                as_ = _safe_int(row.get("FTAG", row.get("AG", 0)))
                ftr = row.get("FTR", row.get("Res", "")).strip()
                winner: Optional[str] = None
                if ftr == "H":
                    winner = home
                elif ftr == "A":
                    winner = away
                elif ftr == "D":
                    winner = "Draw"

                matches.append({
                    "id": mid,
                    "source": "football-data.co.uk",
                    "competition": league_name,
                    "season": season_label,
                    "date": date,
                    "home_team": home,
                    "away_team": away,
                    "home_score": hs,
                    "away_score": as_,
                    "winner": winner,
                    "stadium": None,
                    "referee": row.get("Referee", "").strip() or None,
                    "home_xg": _safe_float(row.get("xG", row.get("xg", ""))),
                    "away_xg": _safe_float(row.get("xGA", "")),
                    "home_shots": _safe_int(row.get("HS", 0)) or None,
                    "away_shots": _safe_int(row.get("AS", 0)) or None,
                    "home_yellow": _safe_int(row.get("HY", 0)) or None,
                    "away_yellow": _safe_int(row.get("AY", 0)) or None,
                    "home_red": _safe_int(row.get("HR", 0)) or None,
                    "away_red": _safe_int(row.get("AR", 0)) or None,
                })

    return matches


# ---------------------------------------------------------------------------
# Build players.ndjson + appearances.ndjson from StatsBomb lineups
# ---------------------------------------------------------------------------

def _build_players_and_appearances(
    sb_matches: List[Dict],
) -> Tuple[List[Dict], List[Dict]]:
    """Read StatsBomb lineup files; produce player and appearance records."""

    players: Dict[str, Dict] = {}       # player_id -> player record
    appearances: List[Dict] = []

    # Build a match lookup for enriching appearances
    match_meta: Dict[str, Dict] = {
        m["id"]: m for m in sb_matches
    }

    print(f"\n  Reading {len(list(RAW_SB_LINEUPS.iterdir()))} lineup files…")
    count = 0

    for lineup_file in sorted(RAW_SB_LINEUPS.iterdir()):
        if not lineup_file.suffix == ".json":
            continue
        match_id = f"sb_{lineup_file.stem}"
        try:
            lineups = json.loads(lineup_file.read_text(encoding="utf-8"))
        except Exception:
            continue

        meta = match_meta.get(match_id, {})

        for team_lineup in lineups:
            team_name = _canonical_team(team_lineup.get("team_name", ""))
            for player in team_lineup.get("lineup", []):
                pid = f"sb_{player.get('player_id', '')}"
                pname = player.get("player_name", "")
                country = (player.get("country") or {}).get("name", "")
                positions = [
                    p.get("position", {}).get("name", "")
                    for p in player.get("positions", [])
                    if p.get("position")
                ]
                jersey = player.get("jersey_number")

                # Upsert player record
                if pid not in players:
                    players[pid] = {
                        "id": pid,
                        "name": pname,
                        "nationality": country,
                        "positions": list(set(positions)),
                        "foot": None,
                        "height_cm": None,
                        "market_value": None,
                        "current_club": None,
                        "source_ids": {"statsbomb_id": str(player.get("player_id", ""))},
                        "teams_seen": [],
                        "comps_seen": [],
                        "career_summary": {
                            "total_appearances": 0,
                            "total_goals": 0,
                            "total_assists": 0,
                        },
                        "season_stats": [],
                    }
                p_rec = players[pid]
                if team_name and team_name not in p_rec["teams_seen"]:
                    p_rec["teams_seen"].append(team_name)
                comp = meta.get("competition", "")
                if comp and comp not in p_rec["comps_seen"]:
                    p_rec["comps_seen"].append(comp)
                # Update positions
                for pos in positions:
                    if pos and pos not in p_rec["positions"]:
                        p_rec["positions"].append(pos)
                p_rec["career_summary"]["total_appearances"] += 1

                # Appearance record
                appearances.append({
                    "player_id": pid,
                    "match_id": match_id,
                    "player_name": pname,
                    "team": team_name,
                    "competition": meta.get("competition", ""),
                    "season": meta.get("season", ""),
                    "date": meta.get("date", ""),
                    "goals": 0,
                    "assists": 0,
                    "yellow_cards": 0,
                    "red_cards": 0,
                    "jersey_number": jersey,
                })

        count += 1
        if count % 100 == 0:
            print(f"    …{count} lineups processed, {len(players)} players, {len(appearances)} apps")

    print(f"  Lineups done: {len(players)} unique players, {len(appearances)} appearances")
    return list(players.values()), appearances


# ---------------------------------------------------------------------------
# Write NDJSON helpers
# ---------------------------------------------------------------------------

def _write_ndjson(records: List[Dict], path: Path, label: str) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    with open(path, "w", encoding="utf-8") as f:
        for rec in records:
            f.write(json.dumps(rec, ensure_ascii=False) + "\n")
    print(f"  Wrote {len(records):,} records → {path.relative_to(ROOT)}")


# ---------------------------------------------------------------------------
# Main builder
# ---------------------------------------------------------------------------

def build_ndjson() -> None:
    print("\n=== Building NDJSON files ===")

    # Matches
    print("\n[matches] Reading StatsBomb…")
    sb_matches = _build_sb_matches()
    print(f"  StatsBomb: {len(sb_matches):,} matches")

    print("[matches] Reading Football-Data CSVs…")
    fduk_matches = _build_fduk_matches()
    print(f"  Football-Data: {len(fduk_matches):,} matches")

    all_matches = sb_matches + fduk_matches
    print(f"[matches] Total: {len(all_matches):,}")
    _write_ndjson(all_matches, OUT_MATCHES, "matches")

    # Players + appearances
    print("\n[players] Building from StatsBomb lineups…")
    players, appearances = _build_players_and_appearances(sb_matches)
    _write_ndjson(players, OUT_PLAYERS, "players")
    _write_ndjson(appearances, OUT_APPEARANCES, "appearances")

    # Summary
    print("\n=== Summary ===")
    print(f"  matches.ndjson     : {len(all_matches):,} records")
    print(f"  players.ndjson     : {len(players):,} records")
    print(f"  appearances.ndjson : {len(appearances):,} records")


# ---------------------------------------------------------------------------
# CLI
# ---------------------------------------------------------------------------

def main() -> None:
    parser = argparse.ArgumentParser(
        description="Fetch soccer data and build NDJSON pipeline files"
    )
    parser.add_argument(
        "--steps",
        default="all",
        help="Which steps to run: all | sb | fduk | build (comma-separated)",
    )
    parser.add_argument(
        "--force",
        action="store_true",
        help="Re-download even if files are already cached",
    )
    args = parser.parse_args()
    steps = {s.strip().lower() for s in args.steps.split(",")}
    run_all = "all" in steps

    if run_all or "sb" in steps:
        fetch_statsbomb(force=args.force)

    if run_all or "fduk" in steps:
        fetch_football_data_uk(force=args.force)

    if run_all or "build" in steps:
        build_ndjson()

    print("\nDone.")


if __name__ == "__main__":
    main()
