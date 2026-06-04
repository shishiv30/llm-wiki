"""
07_build_matches.py
────────────────────
Merges match data from all sources into one canonical matches.ndjson.

Deduplication: StatsBomb matches (which have precise match_id) are primary.
Football-Data.co.uk fills in leagues not covered by StatsBomb.
Understat fills in xG totals for all league matches.

Output schema per match:
{
  "id":            "sb_3788741",
  "competition":   "FIFA World Cup",
  "season":        "2022",
  "stage":         "Final",             // Group/Round of 16/QF/SF/Final
  "date":          "2022-12-18",
  "kick_off":      "18:00",
  "home_team":     "Argentina",
  "away_team":     "France",
  "home_score":    3,
  "away_score":    3,
  "winner":        "Argentina",         // or "Draw"
  "stadium":       "Lusail Stadium",
  "referee":       "Szymon Marciniak",
  "match_week":    null,
  "home_xg":       2.71,
  "away_xg":       2.03,
  "home_shots":    14,
  "away_shots":    9,
  "home_shots_on_target": 7,
  "away_shots_on_target": 5,
  "home_yellow_cards": 1,
  "away_yellow_cards": 2,
  "source_ids": {
    "statsbomb_id":   "3788741",
    "understat_id":   null,
    "footballdata_id": null
  },
  "source": "statsbomb"
}

Run: python scripts/07_build_matches.py
"""

import json
import re
from pathlib import Path
from datetime import datetime

from tqdm import tqdm

SCRIPT_DIR = Path(__file__).parent
DATA_DIR   = SCRIPT_DIR.parent / "data"


def load_ndjson(path: Path) -> list:
    if not path.exists():
        print(f"  ⚠  Not found: {path.name} — skipping")
        return []
    with open(path) as f:
        return [json.loads(line) for line in f if line.strip()]


def norm_date(d: str) -> str:
    """Try to parse date strings into YYYY-MM-DD."""
    if not d:
        return ""
    for fmt in ("%Y-%m-%d", "%d/%m/%Y", "%d/%m/%y", "%Y/%m/%d"):
        try:
            return datetime.strptime(d.strip(), fmt).strftime("%Y-%m-%d")
        except ValueError:
            pass
    return d.strip()


def match_key(home: str, away: str, date: str) -> str:
    h = re.sub(r"\W", "", home.lower())
    a = re.sub(r"\W", "", away.lower())
    d = norm_date(date)
    return f"{h}|{a}|{d}"


def determine_winner(home_score, away_score, home_team, away_team):
    try:
        h, a = int(home_score), int(away_score)
        if h > a:
            return home_team
        elif a > h:
            return away_team
        else:
            return "Draw"
    except (TypeError, ValueError):
        return "Unknown"


def main():
    print("═══════════════════════════════════════════")
    print("  Building Unified Match Database")
    print("═══════════════════════════════════════════\n")

    sb_matches  = load_ndjson(DATA_DIR / "matches_statsbomb.ndjson")
    fd_matches  = load_ndjson(DATA_DIR / "matches_footballdata.ndjson")
    us_matches  = load_ndjson(DATA_DIR / "matches_understat.ndjson")

    print(f"  StatsBomb:           {len(sb_matches):>6,} matches")
    print(f"  Football-Data.co.uk: {len(fd_matches):>6,} matches")
    print(f"  Understat:           {len(us_matches):>6,} matches\n")

    # canonical_id → match dict
    matches: dict[str, dict] = {}
    key_index: dict[str, str] = {}   # match_key → canonical_id

    # ── 1. StatsBomb (most detail: stadium, referee, lineup refs) ────────────
    print("Step 1 — Seeding from StatsBomb …")
    for m in tqdm(sb_matches, leave=False):
        mid = f"sb_{m['match_id']}"
        home, away, date = m.get("home_team",""), m.get("away_team",""), m.get("match_date","")
        key = match_key(home, away, date)

        rec = {
            "id":          mid,
            "competition": m.get("competition", ""),
            "season":      m.get("season", ""),
            "stage":       "",
            "date":        norm_date(date),
            "kick_off":    m.get("kick_off", ""),
            "home_team":   home,
            "away_team":   away,
            "home_score":  m.get("home_score"),
            "away_score":  m.get("away_score"),
            "winner":      determine_winner(m.get("home_score"), m.get("away_score"), home, away),
            "stadium":     m.get("stadium", ""),
            "referee":     m.get("referee", ""),
            "match_week":  m.get("match_week"),
            "home_xg":     None,
            "away_xg":     None,
            "home_shots":  None,
            "away_shots":  None,
            "home_shots_on_target": None,
            "away_shots_on_target": None,
            "home_yellow_cards": None,
            "away_yellow_cards": None,
            "home_red_cards": None,
            "away_red_cards": None,
            "source_ids": {
                "statsbomb_id": str(m["match_id"]),
                "understat_id": None,
                "footballdata_id": None,
            },
            "source": "statsbomb",
        }
        matches[mid] = rec
        key_index[key] = mid

    print(f"  → {len(matches):,} matches from StatsBomb\n")

    # ── 2. Football-Data.co.uk (fills league matches not in StatsBomb) ────────
    print("Step 2 — Adding Football-Data.co.uk …")
    added_fd = 0
    enriched_fd = 0
    for m in tqdm(fd_matches, leave=False):
        home, away, date = m.get("home_team",""), m.get("away_team",""), m.get("date","")
        key = match_key(home, away, date)

        if key in key_index:
            # Enrich existing record with shot/card data
            existing = matches[key_index[key]]
            existing["home_shots"]   = existing["home_shots"]  or m.get("hs")
            existing["away_shots"]   = existing["away_shots"]  or m.get("as_")
            existing["home_shots_on_target"] = existing["home_shots_on_target"] or m.get("hst")
            existing["away_shots_on_target"] = existing["away_shots_on_target"] or m.get("ast")
            existing["home_yellow_cards"] = existing["home_yellow_cards"] or m.get("hy")
            existing["away_yellow_cards"] = existing["away_yellow_cards"] or m.get("ay")
            existing["home_red_cards"]  = existing["home_red_cards"] or m.get("hr")
            existing["away_red_cards"]  = existing["away_red_cards"] or m.get("ar")
            existing["source_ids"]["footballdata_id"] = f"{m['league']}_{date}"
            enriched_fd += 1
        else:
            mid = f"fd_{key}"
            rec = {
                "id":          mid,
                "competition": m.get("league", ""),
                "season":      m.get("season", ""),
                "stage":       "League",
                "date":        norm_date(date),
                "kick_off":    "",
                "home_team":   home,
                "away_team":   away,
                "home_score":  m.get("fthg"),
                "away_score":  m.get("ftag"),
                "winner":      determine_winner(m.get("fthg"), m.get("ftag"), home, away),
                "stadium":     "",
                "referee":     "",
                "match_week":  None,
                "home_xg":     None,
                "away_xg":     None,
                "home_shots":  m.get("hs"),
                "away_shots":  m.get("as_"),
                "home_shots_on_target": m.get("hst"),
                "away_shots_on_target": m.get("ast"),
                "home_yellow_cards": m.get("hy"),
                "away_yellow_cards": m.get("ay"),
                "home_red_cards": m.get("hr"),
                "away_red_cards": m.get("ar"),
                "source_ids": {
                    "statsbomb_id": None,
                    "understat_id": None,
                    "footballdata_id": f"{m['league']}_{date}",
                },
                "source": "football-data.co.uk",
            }
            matches[mid] = rec
            key_index[key] = mid
            added_fd += 1

    print(f"  → Added {added_fd:,} new matches, enriched {enriched_fd:,} existing\n")

    # ── 3. Understat — add xG totals ──────────────────────────────────────────
    print("Step 3 — Merging Understat xG totals …")
    enriched_us = 0
    for m in tqdm(us_matches, leave=False):
        home = m.get("h", {}).get("title", "") if isinstance(m.get("h"), dict) else str(m.get("h",""))
        away = m.get("a", {}).get("title", "") if isinstance(m.get("a"), dict) else str(m.get("a",""))
        date = m.get("datetime", "")[:10] if m.get("datetime") else m.get("date","")
        key = match_key(home, away, date)

        if key in key_index:
            existing = matches[key_index[key]]
            existing["home_xg"] = existing["home_xg"] or _float(
                m.get("xG", {}).get("h") if isinstance(m.get("xG"), dict) else m.get("xg_home"))
            existing["away_xg"] = existing["away_xg"] or _float(
                m.get("xG", {}).get("a") if isinstance(m.get("xG"), dict) else m.get("xg_away"))
            existing["source_ids"]["understat_id"] = str(m.get("id", ""))
            enriched_us += 1

    print(f"  → Enriched {enriched_us:,} matches with xG data\n")

    # ── Save ──────────────────────────────────────────────────────────────────
    out = DATA_DIR / "matches.ndjson"
    with open(out, "w", encoding="utf-8") as f:
        for rec in matches.values():
            f.write(json.dumps(rec, default=str) + "\n")

    # Quick breakdown by competition
    from collections import Counter
    comp_counts = Counter(m["competition"] for m in matches.values())
    print("Match breakdown by competition (top 15):")
    for comp, cnt in comp_counts.most_common(15):
        print(f"  {comp:<40} {cnt:>5,}")

    print(f"\n{'═'*43}")
    print(f"  Total matches: {len(matches):,} → {out.name}")
    print(f"{'═'*43}")


def _float(v):
    try:
        return round(float(v), 3) if v is not None else None
    except (TypeError, ValueError):
        return None


if __name__ == "__main__":
    main()
