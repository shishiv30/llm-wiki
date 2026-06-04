#!/usr/bin/env python3
"""
Fetch missing Football-Data.co.uk season CSVs into data/raw/football_data/{season}/{league}.csv.

Stdlib only. Idempotent: skips non-empty existing files. Tolerates HTTP 404 (e.g. mid-season 2526).

Run from repo root or soccer-data-pipeline/:
  python3 scripts/fetch_missing_csvs.py
"""

from __future__ import annotations

import time
import urllib.error
import urllib.request
from pathlib import Path

SCRIPT_DIR = Path(__file__).resolve().parent
ROOT = SCRIPT_DIR.parent
RAW_FDUK = ROOT / "data" / "raw" / "football_data"
BASE_URL = "https://www.football-data.co.uk/mmz4281/{season}/{league}.csv"

# Match `build_matches.py` SEASON_MAP: Football-Data folder codes from 1993/94 through 2025/26.
def _season_codes(y_first: int = 1993, y_last: int = 2025) -> list[str]:
    return [f"{y % 100:02d}{(y + 1) % 100:02d}" for y in range(y_first, y_last + 1)]


SEASONS = _season_codes(1993, 2025)
LEAGUES = ["E0", "SP1", "D1", "I1", "F1"]

USER_AGENT = (
    "Mozilla/5.0 (compatible; soccer-data-pipeline/1.0; "
    "+https://github.com/local/soccer-data-pipeline)"
)


def fetch_url(url: str) -> tuple[int, bytes]:
    req = urllib.request.Request(
        url,
        headers={"User-Agent": USER_AGENT, "Accept": "*/*"},
    )
    with urllib.request.urlopen(req, timeout=45) as resp:
        return resp.status, resp.read()


def main() -> None:
    downloaded = 0
    skipped = 0
    not_found = 0
    errors = 0

    print("Football-Data.co.uk — missing CSV fetch")
    print(f"Target: {RAW_FDUK}\n")

    for season in SEASONS:
        for league in LEAGUES:
            out_dir = RAW_FDUK / season
            out_path = out_dir / f"{league}.csv"
            url = BASE_URL.format(season=season, league=league)

            if out_path.exists() and out_path.stat().st_size > 0:
                skipped += 1
                time.sleep(0.05)
                continue

            try:
                status, body = fetch_url(url)
                if status != 200:
                    print(f"  WARN {season}/{league}.csv HTTP {status}")
                    errors += 1
                else:
                    text = body.decode("utf-8", errors="replace")
                    if not text.strip() or "404" in text[:200].lower():
                        not_found += 1
                        print(f"  404/empty {season}/{league}.csv")
                    else:
                        out_dir.mkdir(parents=True, exist_ok=True)
                        out_path.write_text(text, encoding="utf-8")
                        downloaded += 1
                        print(f"  OK {season}/{league}.csv ({len(text):,} bytes)")
            except urllib.error.HTTPError as e:
                if e.code == 404:
                    not_found += 1
                    print(f"  404 {season}/{league}.csv")
                else:
                    errors += 1
                    print(f"  ERROR {season}/{league}.csv: {e}")
            except Exception as e:
                errors += 1
                print(f"  ERROR {season}/{league}.csv: {e}")

            time.sleep(1.0)

    print(f"\nSummary: downloaded={downloaded}, skipped={skipped}, 404={not_found}, errors={errors}")


if __name__ == "__main__":
    main()
