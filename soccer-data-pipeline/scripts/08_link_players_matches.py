"""
08_link_players_matches.py
───────────────────────────
Builds the cross-reference between players and matches.

This script:
  1. Reads appearances_statsbomb.ndjson (raw player×match rows from lineups)
  2. Resolves player canonical IDs from players.ndjson
  3. Resolves match canonical IDs from matches.ndjson
  4. Merges any per-match stats (goals, assists, cards)
  5. Outputs appearances.ndjson — one row per player-match link

Appearance record schema:
{
  "player_id":     "sb_5503",          // canonical player ID
  "match_id":      "sb_3788741",       // canonical match ID
  "player_name":   "Lionel Messi",
  "team":          "Argentina",
  "competition":   "FIFA World Cup",
  "season":        "2022",
  "date":          "2022-12-18",
  "goals":         2,
  "assists":       0,
  "yellow_cards":  0,
  "red_cards":     0,
  "minutes_played": 120,
  "source":        "statsbomb"
}

Run: python scripts/08_link_players_matches.py
"""

import json
from pathlib import Path
from collections import defaultdict

from tqdm import tqdm

SCRIPT_DIR = Path(__file__).parent
DATA_DIR   = SCRIPT_DIR.parent / "data"


def load_ndjson(path: Path) -> list:
    if not path.exists():
        print(f"  ⚠  Not found: {path.name} — skipping")
        return []
    with open(path) as f:
        return [json.loads(line) for line in f if line.strip()]


def main():
    print("═══════════════════════════════════════════")
    print("  Linking Players ↔ Matches")
    print("═══════════════════════════════════════════\n")

    # ── Load canonical datasets ───────────────────────────────────────────────
    players_list = load_ndjson(DATA_DIR / "players.ndjson")
    matches_list = load_ndjson(DATA_DIR / "matches.ndjson")
    sb_apps      = load_ndjson(DATA_DIR / "appearances_statsbomb.ndjson")

    print(f"  Canonical players:     {len(players_list):>7,}")
    print(f"  Canonical matches:     {len(matches_list):>7,}")
    print(f"  StatsBomb appearances: {len(sb_apps):>7,}\n")

    # ── Build lookup indexes ──────────────────────────────────────────────────
    # statsbomb_player_id → canonical_player_id
    sb_pid_to_cid: dict[str, str] = {}
    for p in players_list:
        sb_id = p.get("source_ids", {}).get("statsbomb_id", "")
        if sb_id:
            sb_pid_to_cid[sb_id] = p["id"]

    # statsbomb_match_id → canonical_match_id
    sb_mid_to_cid: dict[str, str] = {}
    for m in matches_list:
        sb_id = m.get("source_ids", {}).get("statsbomb_id", "")
        if sb_id:
            sb_mid_to_cid[sb_id] = m["id"]

    # canonical_match_id → match meta (for competition/season/date)
    match_meta: dict[str, dict] = {m["id"]: m for m in matches_list}

    # ── Build player name → canonical_id fallback index ──────────────────────
    import unicodedata, re

    def norm(s):
        s = unicodedata.normalize("NFD", s)
        s = "".join(c for c in s if unicodedata.category(c) != "Mn")
        return re.sub(r"\s+", " ", s.lower().strip())

    name_to_cid: dict[str, str] = {}
    for p in players_list:
        name_to_cid[norm(p["name"])] = p["id"]
        for alias in p.get("aliases", []):
            name_to_cid[norm(alias)] = p["id"]

    # ── Resolve appearances ───────────────────────────────────────────────────
    print("Step 1 — Resolving StatsBomb appearances …")
    resolved_apps = []
    unresolved_player = 0
    unresolved_match  = 0

    for app in tqdm(sb_apps, leave=False):
        sb_pid  = str(app.get("player_id", ""))
        sb_mid  = str(app.get("match_id",  ""))

        # Resolve player
        cid_player = sb_pid_to_cid.get(sb_pid)
        if not cid_player:
            unresolved_player += 1
            continue

        # Resolve match
        cid_match = sb_mid_to_cid.get(sb_mid)
        if not cid_match:
            unresolved_match += 1
            continue

        meta = match_meta.get(cid_match, {})

        resolved_apps.append({
            "player_id":      cid_player,
            "match_id":       cid_match,
            "player_name":    app.get("player_name", ""),
            "team":           app.get("team", ""),
            "competition":    meta.get("competition", app.get("competition", "")),
            "season":         meta.get("season", ""),
            "date":           meta.get("date", app.get("match_date", "")),
            "goals":          app.get("goals", 0),
            "assists":        app.get("assists", 0),
            "yellow_cards":   app.get("yellow_cards", 0),
            "red_cards":      app.get("red_cards", 0),
            "minutes_played": app.get("minutes_played"),
            "source":         "statsbomb",
        })

    print(f"  → Resolved: {len(resolved_apps):,}")
    print(f"  → Unresolved players: {unresolved_player:,}")
    print(f"  → Unresolved matches: {unresolved_match:,}\n")

    # ── Aggregate stats per player across competitions ────────────────────────
    print("Step 2 — Computing career summaries …")
    career: dict[str, dict] = defaultdict(lambda: {
        "total_goals": 0,
        "total_assists": 0,
        "total_appearances": 0,
        "total_yellow_cards": 0,
        "total_red_cards": 0,
        "competitions": set(),
    })
    for app in resolved_apps:
        pid = app["player_id"]
        career[pid]["total_goals"]       += app.get("goals", 0) or 0
        career[pid]["total_assists"]     += app.get("assists", 0) or 0
        career[pid]["total_appearances"] += 1
        career[pid]["total_yellow_cards"]+= app.get("yellow_cards", 0) or 0
        career[pid]["total_red_cards"]   += app.get("red_cards", 0) or 0
        career[pid]["competitions"].add(app.get("competition", ""))

    # Patch career summaries back into players.ndjson
    print("Step 3 — Patching career summaries into players.ndjson …")
    updated_players = []
    for p in players_list:
        c = career.get(p["id"])
        if c:
            p["career_summary"] = {
                "total_goals":       c["total_goals"],
                "total_assists":     c["total_assists"],
                "total_appearances": c["total_appearances"],
                "total_yellow_cards": c["total_yellow_cards"],
                "total_red_cards":   c["total_red_cards"],
                "competitions":      sorted(c["competitions"]),
            }
        else:
            p.setdefault("career_summary", None)
        updated_players.append(p)

    # ── Save ──────────────────────────────────────────────────────────────────
    out_apps = DATA_DIR / "appearances.ndjson"
    with open(out_apps, "w") as f:
        for a in resolved_apps:
            f.write(json.dumps(a, default=str) + "\n")

    out_players = DATA_DIR / "players.ndjson"
    with open(out_players, "w") as f:
        for p in updated_players:
            f.write(json.dumps(p, default=str) + "\n")

    # Top scorers sample
    top_scorers = sorted(
        [(p["id"], p["name"], p.get("career_summary", {}) or {}) for p in updated_players],
        key=lambda x: x[2].get("total_goals", 0),
        reverse=True
    )[:15]

    print("\nTop 15 scorers in the dataset:")
    for pid, name, cs in top_scorers:
        g = cs.get("total_goals", 0)
        a = cs.get("total_appearances", 0)
        print(f"  {name:<30} {g:>4} goals in {a:>4} apps")

    print(f"\n{'═'*43}")
    print(f"  appearances.ndjson: {len(resolved_apps):,} rows")
    print(f"  players.ndjson:     {len(updated_players):,} rows (with career summaries)")
    print(f"{'═'*43}")


if __name__ == "__main__":
    main()
