"""
06_build_players.py
────────────────────
Merges all player data from every source into one canonical players.ndjson.

Deduplication strategy:
  • Primary key: lowercase normalized name + birth_date (when available)
  • StatsBomb IDs are authoritative for international/UCL players
  • FBref IDs are authoritative for league season stats
  • Transfermarkt IDs are authoritative for market values
  • Understat IDs are authoritative for xG

Output schema per player:
{
  "id":            "sb_5503",           // canonical ID (source_originalID)
  "name":          "Lionel Messi",
  "aliases":       ["L. Messi"],
  "birth_date":    "1987-06-24",
  "nationality":   "Argentina",
  "positions":     ["Right Wing", "Second Striker"],
  "foot":          "left",
  "height_cm":     170,
  "weight_kg":     72,
  "current_club":  "Inter Miami",
  "market_value":  15000000,
  "source_ids": {
    "statsbomb_id": "5503",
    "fbref_id":     "d70ce98e",
    "understat_id": "2097",
    "transfermarkt_id": "28003"
  },
  "teams_seen":    ["Argentina", "FC Barcelona", "PSG", "Inter Miami"],
  "comps_seen":    ["World Cup 2022", "UCL 2020/21", ...],
  "season_stats":  [
    {
      "season":       "2023-2024",
      "league":       "MLS",
      "team":         "Inter Miami",
      "source":       "fbref",
      "minutes":      1600,
      "goals":        11,
      "assists":      12,
      "xg":           9.8,
      "xag":          8.5,
      ...
    }
  ]
}

Run: python scripts/06_build_players.py
"""

import json
import re
from collections import defaultdict
from pathlib import Path

from tqdm import tqdm

SCRIPT_DIR = Path(__file__).parent
DATA_DIR   = SCRIPT_DIR.parent / "data"


def load_ndjson(path: Path) -> list:
    if not path.exists():
        print(f"  ⚠  Not found: {path.name} — skipping")
        return []
    with open(path) as f:
        return [json.loads(line) for line in f if line.strip()]


def normalize_name(name: str) -> str:
    """Lowercase, strip accents, collapse whitespace."""
    import unicodedata
    name = unicodedata.normalize("NFD", name)
    name = "".join(c for c in name if unicodedata.category(c) != "Mn")
    return re.sub(r"\s+", " ", name.lower().strip())


def make_key(name: str, birth_date: str = "") -> str:
    return f"{normalize_name(name)}|{birth_date[:10] if birth_date else ''}"


def main():
    print("═══════════════════════════════════════════")
    print("  Building Unified Player Database")
    print("═══════════════════════════════════════════\n")

    # ── Load all source files ─────────────────────────────────────────────────
    sb_players   = load_ndjson(DATA_DIR / "players_statsbomb.ndjson")
    fbref_stats  = load_ndjson(DATA_DIR / "players_fbref.ndjson")
    tm_players   = load_ndjson(DATA_DIR / "players_transfermarkt.ndjson")
    us_players   = load_ndjson(DATA_DIR / "players_understat.ndjson")

    print(f"  StatsBomb:      {len(sb_players):>6,} players")
    print(f"  FBref:          {len(fbref_stats):>6,} player-seasons")
    print(f"  Transfermarkt:  {len(tm_players):>6,} valuations")
    print(f"  Understat:      {len(us_players):>6,} player-seasons\n")

    # ── Index for deduplication ───────────────────────────────────────────────
    # canonical_id → player dict
    players: dict[str, dict] = {}
    # name_key → canonical_id
    name_index: dict[str, str] = {}

    def get_or_create(name: str, birth_date: str, source_prefix: str, source_id: str) -> dict:
        key = make_key(name, birth_date)
        if key in name_index:
            return players[name_index[key]]
        cid = f"{source_prefix}_{source_id}"
        p = {
            "id":           cid,
            "name":         name,
            "aliases":      [],
            "birth_date":   birth_date,
            "nationality":  "",
            "positions":    [],
            "foot":         "",
            "height_cm":    None,
            "weight_kg":    None,
            "current_club": "",
            "market_value": None,
            "source_ids":   {},
            "teams_seen":   [],
            "comps_seen":   [],
            "season_stats": [],
        }
        players[cid] = p
        name_index[key] = cid
        return p

    # ── 1. Seed from StatsBomb (best bio data for international players) ────
    print("Step 1 — Seeding from StatsBomb …")
    for sb in tqdm(sb_players, leave=False):
        p = get_or_create(
            sb["name"],
            sb.get("birth_date", ""),
            "sb",
            sb["player_id"]
        )
        p["source_ids"]["statsbomb_id"] = sb["player_id"]
        if sb.get("nationality"):
            p["nationality"] = sb["nationality"]
        for pos in sb.get("positions", []):
            if pos and pos not in p["positions"]:
                p["positions"].append(pos)
        for t in sb.get("teams_seen", []):
            if t not in p["teams_seen"]:
                p["teams_seen"].append(t)
        for c in sb.get("comps_seen", []):
            if c not in p["comps_seen"]:
                p["comps_seen"].append(c)

    print(f"  → {len(players):,} unique players after StatsBomb\n")

    # ── 2. Merge FBref season stats ───────────────────────────────────────────
    print("Step 2 — Merging FBref season stats …")
    for row in tqdm(fbref_stats, leave=False):
        name = row.get("player") or row.get("name") or ""
        if not name:
            continue
        p = get_or_create(name, row.get("birth_date", ""), "fbref", str(row.get("player_id", name)))
        if "fbref_id" not in p["source_ids"]:
            p["source_ids"]["fbref_id"] = str(row.get("player_id", ""))

        # Enrich bio fields if missing
        if not p["nationality"] and row.get("nationality"):
            p["nationality"] = str(row["nationality"])
        if not p["positions"] and row.get("position"):
            p["positions"] = [str(row["position"])]

        # Build season_stats entry
        stat = {
            "season":      row.get("season", ""),
            "league":      row.get("league", ""),
            "team":        row.get("team") or row.get("squad", ""),
            "source":      "fbref",
            "minutes":     _num(row.get("minutes_90s") or row.get("minutes")),
            "goals":       _num(row.get("goals")),
            "assists":     _num(row.get("assists")),
            "xg":          _num(row.get("xg") or row.get("xG")),
            "xag":         _num(row.get("xag") or row.get("xAG")),
            "npxg":        _num(row.get("npxg") or row.get("npxG")),
            "shots":       _num(row.get("shots")),
            "shots_on_target": _num(row.get("shots_on_target")),
            "key_passes":  _num(row.get("key_passes")),
            "progressive_passes": _num(row.get("progressive_passes")),
            "tackles":     _num(row.get("tackles")),
            "interceptions": _num(row.get("interceptions")),
            "yellow_cards": _num(row.get("cards_yellow")),
            "red_cards":   _num(row.get("cards_red")),
        }
        p["season_stats"].append(stat)

    print(f"  → {len(players):,} players after FBref\n")

    # ── 3. Merge Transfermarkt (market values + bio) ──────────────────────────
    print("Step 3 — Merging Transfermarkt …")
    for row in tqdm(tm_players, leave=False):
        name = row.get("player") or row.get("name") or ""
        if not name:
            continue
        p = get_or_create(name, row.get("date_of_birth", ""), "tm", str(row.get("player_id", name)))
        p["source_ids"]["transfermarkt_id"] = str(row.get("player_id", ""))

        if not p["nationality"] and row.get("nationality"):
            p["nationality"] = str(row["nationality"])
        if not p["foot"] and row.get("foot"):
            p["foot"] = str(row["foot"])
        if not p["height_cm"] and row.get("height_in_cm"):
            p["height_cm"] = _num(row["height_in_cm"])
        if row.get("market_value_in_eur"):
            p["market_value"] = _num(row["market_value_in_eur"])
        if row.get("current_club"):
            p["current_club"] = str(row["current_club"])

    print(f"  → {len(players):,} players after Transfermarkt\n")

    # ── 4. Merge Understat xG season data ────────────────────────────────────
    print("Step 4 — Merging Understat xG …")
    for row in tqdm(us_players, leave=False):
        name = row.get("player_name") or row.get("name") or ""
        if not name:
            continue
        p = get_or_create(name, "", "us", str(row.get("id", name)))
        if "understat_id" not in p["source_ids"]:
            p["source_ids"]["understat_id"] = str(row.get("id", ""))

        stat = {
            "season":  row.get("season", ""),
            "league":  row.get("league", ""),
            "team":    row.get("team_title", ""),
            "source":  "understat",
            "games":   _num(row.get("games")),
            "goals":   _num(row.get("goals")),
            "assists": _num(row.get("assists")),
            "xg":      _num(row.get("xG")),
            "xag":     _num(row.get("xA")),
            "shots":   _num(row.get("shots")),
            "key_passes": _num(row.get("key_passes")),
            "yellow_cards": _num(row.get("yellow_cards")),
            "red_cards": _num(row.get("red_cards")),
            "npxg":    _num(row.get("npg")),
            "npxg_per90": _num(row.get("npxG_per90")),
        }
        p["season_stats"].append(stat)

    print(f"  → {len(players):,} total players after all sources\n")

    # ── Save ──────────────────────────────────────────────────────────────────
    out = DATA_DIR / "players.ndjson"
    with open(out, "w", encoding="utf-8") as f:
        for p in players.values():
            f.write(json.dumps(p, default=str) + "\n")

    # Summary stats
    with_bio  = sum(1 for p in players.values() if p["birth_date"])
    with_nat  = sum(1 for p in players.values() if p["nationality"])
    with_pos  = sum(1 for p in players.values() if p["positions"])
    with_stat = sum(1 for p in players.values() if p["season_stats"])
    with_mval = sum(1 for p in players.values() if p["market_value"])

    print(f"{'═'*43}")
    print(f"  Players total:            {len(players):>7,}")
    print(f"  With birth date:          {with_bio:>7,}")
    print(f"  With nationality:         {with_nat:>7,}")
    print(f"  With position:            {with_pos:>7,}")
    print(f"  With season stats:        {with_stat:>7,}")
    print(f"  With market value:        {with_mval:>7,}")
    print(f"  → Saved to: {out.name}")
    print(f"{'═'*43}")


def _num(v):
    if v is None:
        return None
    try:
        f = float(v)
        return int(f) if f == int(f) else round(f, 3)
    except (ValueError, TypeError):
        return None


if __name__ == "__main__":
    main()
