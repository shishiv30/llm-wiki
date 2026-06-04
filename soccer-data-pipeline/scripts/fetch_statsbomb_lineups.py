#!/usr/bin/env python3
"""
Fetch StatsBomb Open Data match lists and lineup JSON for selected competitions.

Targets (competition_id, season_id, label):
  - UEFA Euro 2020: (55, 43)
  - UEFA Euro 2024: (55, 282)
  - UCL 2018/19:     (16, 76)

Caches matches to data/raw/statsbomb/matches/{comp_id}/{season_id}.json
Caches lineups to data/raw/statsbomb/lineups/{match_id}.json (same path as build_players_appearances.py).

Stdlib only. Skips lineup if file already exists.

Run:
  python3 scripts/fetch_statsbomb_lineups.py
"""

from __future__ import annotations

import json
import time
import urllib.error
import urllib.request
from pathlib import Path

SCRIPT_DIR = Path(__file__).resolve().parent
ROOT = SCRIPT_DIR.parent
RAW_MATCHES = ROOT / "data" / "raw" / "statsbomb" / "matches"
RAW_LINEUPS = ROOT / "data" / "raw" / "statsbomb" / "lineups"

SB_RAW_BASE = "https://raw.githubusercontent.com/statsbomb/open-data/master/data"

TARGETS = [
    (55, 43, "UEFA Euro 2020"),
    (55, 282, "UEFA Euro 2024"),
    (16, 76, "UCL 2018/19"),
]

USER_AGENT = (
    "Mozilla/5.0 (compatible; soccer-data-pipeline/1.0; "
    "+https://github.com/local/soccer-data-pipeline)"
)


def fetch_bytes(url: str) -> bytes:
    req = urllib.request.Request(
        url,
        headers={"User-Agent": USER_AGENT, "Accept": "*/*"},
    )
    with urllib.request.urlopen(req, timeout=60) as resp:
        return resp.read()


def main() -> None:
    RAW_MATCHES.mkdir(parents=True, exist_ok=True)
    RAW_LINEUPS.mkdir(parents=True, exist_ok=True)

    total_fetched = 0
    total_skipped = 0
    total_errors = 0

    print("StatsBomb — match lists + lineups (Euro 2020, Euro 2024, UCL 2018/19)\n")

    for comp_id, season_id, label in TARGETS:
        match_url = f"{SB_RAW_BASE}/matches/{comp_id}/{season_id}.json"
        match_cache = RAW_MATCHES / str(comp_id) / f"{season_id}.json"

        try:
            print(f"  GET matches {label} ({comp_id}/{season_id}) …")
            raw = fetch_bytes(match_url)
            match_cache.parent.mkdir(parents=True, exist_ok=True)
            match_cache.write_bytes(raw)
            matches = json.loads(raw.decode("utf-8"))
        except urllib.error.HTTPError as e:
            print(f"  FAIL matches {label}: HTTP {e.code}")
            total_errors += 1
            continue
        except Exception as e:
            print(f"  FAIL matches {label}: {e}")
            total_errors += 1
            continue

        if not isinstance(matches, list):
            print(f"  WARN {label}: expected list, got {type(matches)}")
            continue

        fetched = 0
        skipped = 0
        for m in matches:
            mid = m.get("match_id")
            if mid is None:
                continue
            lineup_path = RAW_LINEUPS / f"{int(mid)}.json"
            if lineup_path.exists() and lineup_path.stat().st_size > 0:
                skipped += 1
                continue
            lineup_url = f"{SB_RAW_BASE}/lineups/{int(mid)}.json"
            try:
                body = fetch_bytes(lineup_url)
                lineup_path.write_bytes(body)
                fetched += 1
                time.sleep(0.1)
            except urllib.error.HTTPError as e:
                print(f"    WARN lineup {mid}: HTTP {e.code}")
                total_errors += 1
            except Exception as e:
                print(f"    WARN lineup {mid}: {e}")
                total_errors += 1

        total_fetched += fetched
        total_skipped += skipped
        print(f"  {label}: lineups fetched={fetched}, skipped(existing)={skipped}, matches={len(matches)}")

    print(f"\nGrand total: lineups fetched={total_fetched}, lineups skipped={total_skipped}, errors={total_errors}")


if __name__ == "__main__":
    main()
