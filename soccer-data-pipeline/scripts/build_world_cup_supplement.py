#!/usr/bin/env python3
"""
Download openfootball/worldcup.json (CC0) and append canonical match rows to
`data/world_cup_supplement.ndjson` for wiki tournament table generation.

Skips 2018 — those matches already live in `matches.ndjson` (StatsBomb).

Run (network required):
  python3 soccer-data-pipeline/scripts/build_world_cup_supplement.py
"""

from __future__ import annotations

import json
import re
import urllib.request
from pathlib import Path
from typing import Any, Dict, List, Optional, Tuple

SCRIPT_DIR = Path(__file__).resolve().parent
PIPELINE_ROOT = SCRIPT_DIR.parent
OUT_PATH = PIPELINE_ROOT / "data" / "world_cup_supplement.ndjson"

BASE = "https://raw.githubusercontent.com/openfootball/worldcup.json/master"
# Every men's finals year 1990–2026 except 2018 (StatsBomb in main NDJSON).
YEARS = [1990, 1994, 1998, 2002, 2006, 2010, 2014, 2022, 2026]


def slug_token(s: str) -> str:
    x = s.lower().replace("&", "and")
    x = re.sub(r"[^a-z0-9]+", "_", x)
    return x.strip("_") or "x"


def round_to_stage(round_name: str, group: Optional[str]) -> str:
    if group:
        return "Group Stage"
    r = (round_name or "").strip()
    mapping = {
        "Round of 32": "Round of 32",
        "Round of 16": "Round of 16",
        "Quarter-finals": "Quarter-final",
        "Quarter-final": "Quarter-final",
        "Semi-finals": "Semi-final",
        "Semi-final": "Semi-final",
        "Third place match": "3rd Place Final",
        "Match for third place": "3rd Place Final",
        "Final": "Final",
    }
    return mapping.get(r, r or "Other")


def score_from_openfootball(score_obj: Any) -> Tuple[Optional[int], Optional[int]]:
    """Prefer full-time; if extra time exists (and differs meaningfully), show ET result."""
    if not score_obj or not isinstance(score_obj, dict):
        return None, None
    if "et" in score_obj and isinstance(score_obj["et"], (list, tuple)) and len(score_obj["et"]) == 2:
        a, b = score_obj["et"]
        return int(a), int(b)
    if "ft" in score_obj and isinstance(score_obj["ft"], (list, tuple)) and len(score_obj["ft"]) == 2:
        a, b = score_obj["ft"]
        return int(a), int(b)
    return None, None


def fetch_json(year: int) -> Dict[str, Any]:
    url = f"{BASE}/{year}/worldcup.json"
    req = urllib.request.Request(url, headers={"User-Agent": "llm-wiki-worldcup-supplement/1.0"})
    with urllib.request.urlopen(req, timeout=60) as resp:
        return json.loads(resp.read().decode("utf-8"))


def convert(year: int, data: Dict[str, Any]) -> List[Dict[str, Any]]:
    rows: List[Dict[str, Any]] = []
    for i, m in enumerate(data.get("matches") or []):
        t1 = str(m.get("team1") or "").strip()
        t2 = str(m.get("team2") or "").strip()
        dt = str(m.get("date") or "").strip()
        grp = m.get("group")
        if isinstance(grp, str):
            grp = grp.strip() or None
        else:
            grp = None
        stage = round_to_stage(str(m.get("round") or ""), grp)
        hs, aws = score_from_openfootball(m.get("score"))
        mid = f"of_world_cup_{year}_{dt}_{slug_token(t1)}_{slug_token(t2)}_{i}"
        row: Dict[str, Any] = {
            "id": mid,
            "source": "openfootball/worldcup.json",
            "competition": "FIFA World Cup",
            "competition_code": "FIFA World Cup",
            "country": "International",
            "season": str(year),
            "date": dt,
            "stage": stage,
            "home_team": t1,
            "away_team": t2,
            "home_score": hs,
            "away_score": aws,
        }
        rows.append(row)
    return rows


def main() -> None:
    all_rows: List[Dict[str, Any]] = []
    for y in YEARS:
        print(f"  fetching {y} …")
        data = fetch_json(y)
        part = convert(y, data)
        print(f"    {len(part)} matches")
        all_rows.extend(part)

    OUT_PATH.parent.mkdir(parents=True, exist_ok=True)
    with open(OUT_PATH, "w", encoding="utf-8") as f:
        for r in all_rows:
            f.write(json.dumps(r, ensure_ascii=False) + "\n")
    print(f"\n  wrote {OUT_PATH} ({len(all_rows)} lines)")


if __name__ == "__main__":
    main()
