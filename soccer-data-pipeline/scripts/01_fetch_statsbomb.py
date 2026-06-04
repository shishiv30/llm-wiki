"""
01_fetch_statsbomb.py
─────────────────────
Fetches all StatsBomb Open Data (free, no auth) from their GitHub repository.
Covers: Champions League (18 seasons), FIFA World Cup (2018 & 2022),
        UEFA Euro (2020/2021), La Liga, Premier League, and more.

Outputs (written to ../data/):
  • competitions.json          — catalog of all available competitions
  • matches.ndjson             — one match record per line
  • players_statsbomb.ndjson   — unique players extracted from lineups
  • appearances_statsbomb.ndjson — player × match appearance rows

Run: python scripts/01_fetch_statsbomb.py
"""

import json
import os
import sys
from pathlib import Path
from collections import defaultdict

import pandas as pd
from statsbombpy import sb
from tqdm import tqdm

# ── Paths ─────────────────────────────────────────────────────────────────────
SCRIPT_DIR = Path(__file__).parent
DATA_DIR = SCRIPT_DIR.parent / "data"
DATA_DIR.mkdir(exist_ok=True)

# ── Target competitions (competition_id, season_id) ───────────────────────────
# StatsBomb IDs — all freely available in their open-data repo.
# Format: (competition_id, season_id, human_label)
TARGET_COMPETITIONS = [
    # FIFA World Cup
    (43, 3,   "World Cup 2018"),
    (43, 106, "World Cup 2022"),
    # UEFA Euro (Men's)
    (55, 43,  "Euro 2020 (2021)"),
    (55, 282, "Euro 2024"),
    # UEFA Champions League — StatsBomb has 18 free seasons
    (16, 1,   "UCL 2003/04"),
    (16, 2,   "UCL 2004/05"),
    (16, 3,   "UCL 2005/06"),
    (16, 4,   "UCL 2006/07"),
    (16, 5,   "UCL 2007/08"),
    (16, 6,   "UCL 2008/09"),
    (16, 7,   "UCL 2009/10"),
    (16, 8,   "UCL 2010/11"),
    (16, 9,   "UCL 2011/12"),
    (16, 10,  "UCL 2012/13"),
    (16, 11,  "UCL 2013/14"),
    (16, 12,  "UCL 2014/15"),
    (16, 13,  "UCL 2015/16"),
    (16, 14,  "UCL 2016/17"),
    (16, 15,  "UCL 2017/18"),
    (16, 16,  "UCL 2018/19"),
    (16, 37,  "UCL 2019/20"),
    (16, 44,  "UCL 2020/21"),
    # La Liga (large free sample)
    (11, 90,  "La Liga 2020/21"),
    (11, 37,  "La Liga 2019/20"),
    # Premier League
    (2,  44,  "Premier League 2003/04"),
    # FA Women's Super League (bonus)
    (37, 42,  "WSL 2019/20"),
]


def get_all_competitions() -> dict:
    """Return the full StatsBomb competitions catalog."""
    comps = sb.competitions()
    out_path = DATA_DIR / "competitions_statsbomb.json"
    comps.to_json(out_path, orient="records", indent=2)
    print(f"✓ Saved {len(comps)} competition entries → {out_path.name}")
    return comps.set_index(["competition_id", "season_id"]).to_dict(orient="index")


def fetch_competition(comp_id: int, season_id: int, label: str,
                      all_matches: list, all_players: dict, all_appearances: list):
    """Pull all matches + lineups for one competition/season."""
    try:
        matches_df = sb.matches(competition_id=comp_id, season_id=season_id)
    except Exception as e:
        print(f"  ⚠  Could not load {label}: {e}")
        return

    print(f"  → {label}: {len(matches_df)} matches")

    for _, match in tqdm(matches_df.iterrows(), total=len(matches_df),
                         desc=f"  {label}", leave=False):
        match_id = int(match["match_id"])

        match_record = {
            "match_id":         match_id,
            "competition_id":   comp_id,
            "season_id":        season_id,
            "competition":      match.get("competition", {}).get("competition_name", label),
            "season":           match.get("season", {}).get("season_name", ""),
            "match_date":       str(match.get("match_date", "")),
            "kick_off":         str(match.get("kick_off", "")),
            "home_team":        match.get("home_team", {}).get("home_team_name", ""),
            "away_team":        match.get("away_team", {}).get("away_team_name", ""),
            "home_score":       int(match.get("home_score", 0) or 0),
            "away_score":       int(match.get("away_score", 0) or 0),
            "stadium":          match.get("stadium", {}).get("name", "") if isinstance(match.get("stadium"), dict) else "",
            "referee":          match.get("referee", {}).get("name", "") if isinstance(match.get("referee"), dict) else "",
            "match_week":       match.get("match_week", None),
            "source":           "statsbomb",
        }
        all_matches.append(match_record)

        # Pull lineups to extract players + appearances
        try:
            lineups = sb.lineups(match_id=match_id)
        except Exception:
            continue

        for team_name, lineup_df in lineups.items():
            for _, player_row in lineup_df.iterrows():
                pid = str(player_row["player_id"])
                player_name = player_row["player_name"]

                # Upsert player record (keep enriched version)
                if pid not in all_players:
                    all_players[pid] = {
                        "player_id":    pid,
                        "source":       "statsbomb",
                        "name":         player_name,
                        "nickname":     player_row.get("player_nickname", ""),
                        "birth_date":   str(player_row.get("birth_date", "")),
                        "nationality":  player_row.get("country", {}).get("name", "") if isinstance(player_row.get("country"), dict) else "",
                        "positions":    [],
                        "teams_seen":   set(),
                        "comps_seen":   set(),
                    }
                p = all_players[pid]
                p["teams_seen"].add(team_name)
                p["comps_seen"].add(label)

                # Positions
                positions = player_row.get("positions", [])
                if isinstance(positions, list):
                    for pos in positions:
                        pname = pos.get("position", "") if isinstance(pos, dict) else str(pos)
                        if pname and pname not in p["positions"]:
                            p["positions"].append(pname)

                # Appearance record
                appearance = {
                    "player_id":   pid,
                    "match_id":    match_id,
                    "team":        team_name,
                    "competition": label,
                    "match_date":  match_record["match_date"],
                    "source":      "statsbomb",
                    # Stats fields (filled by event parsing if needed — see below)
                    "goals":       0,
                    "assists":     0,
                    "yellow_cards": 0,
                    "red_cards":   0,
                    "minutes_played": None,
                }
                all_appearances.append(appearance)


def enrich_appearances_from_events(match_id: int, appearances_by_pid: dict):
    """Parse events for a match and add goals/assists/cards to appearances."""
    try:
        events = sb.events(match_id=match_id)
    except Exception:
        return

    for _, ev in events.iterrows():
        pid = str(ev.get("player_id", ""))
        if not pid or pid not in appearances_by_pid:
            continue
        app = appearances_by_pid[pid]

        etype = ev.get("type", {})
        etype_name = etype.get("name", "") if isinstance(etype, dict) else str(etype)

        if etype_name == "Shot":
            outcome = ev.get("shot", {})
            if isinstance(outcome, dict) and outcome.get("outcome", {}).get("name") == "Goal":
                app["goals"] += 1

        elif etype_name == "Bad Behaviour":
            card = ev.get("bad_behaviour", {})
            if isinstance(card, dict):
                card_type = card.get("card", {}).get("name", "")
                if "Yellow" in card_type:
                    app["yellow_cards"] += 1
                elif "Red" in card_type:
                    app["red_cards"] += 1


def save_ndjson(records: list, path: Path):
    """Write records as newline-delimited JSON."""
    with open(path, "w", encoding="utf-8") as f:
        for rec in records:
            f.write(json.dumps(rec, default=str) + "\n")
    print(f"✓ Saved {len(records):,} records → {path.name}")


def main():
    print("═══════════════════════════════════════════")
    print("  StatsBomb Open Data — Full Fetch")
    print("═══════════════════════════════════════════\n")

    print("Step 1 — Loading competitions catalog …")
    get_all_competitions()

    all_matches:      list = []
    all_players:      dict = {}   # pid → dict
    all_appearances:  list = []

    print(f"\nStep 2 — Fetching {len(TARGET_COMPETITIONS)} competition/seasons …\n")
    for comp_id, season_id, label in TARGET_COMPETITIONS:
        fetch_competition(comp_id, season_id, label, all_matches, all_players, all_appearances)

    # Serialize sets → lists for JSON
    players_list = []
    for p in all_players.values():
        p["teams_seen"] = sorted(p["teams_seen"])
        p["comps_seen"] = sorted(p["comps_seen"])
        players_list.append(p)

    print(f"\nStep 3 — Saving outputs …")
    save_ndjson(all_matches,     DATA_DIR / "matches_statsbomb.ndjson")
    save_ndjson(players_list,    DATA_DIR / "players_statsbomb.ndjson")
    save_ndjson(all_appearances, DATA_DIR / "appearances_statsbomb.ndjson")

    print(f"\n{'═'*43}")
    print(f"  Done!  {len(all_matches):,} matches | "
          f"{len(players_list):,} players | "
          f"{len(all_appearances):,} appearances")
    print(f"{'═'*43}")


if __name__ == "__main__":
    main()
