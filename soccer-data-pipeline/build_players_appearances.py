#!/usr/bin/env python3
"""
build_players_appearances.py
─────────────────────────────
Reads StatsBomb lineup JSON files and builds:
  - data/players.ndjson  (one record per unique player)
  - data/appearances.ndjson  (one record per player-match)

Usage:
    python3 build_players_appearances.py

Expects lineup files in:
    data/raw/statsbomb/lineups/{match_id}.json

Each lineup file has this structure:
  [
    {
      "team_id": 971,
      "team_name": "Chelsea FCW",
      "lineup": [
        {
          "player_id": 4633,
          "player_name": "Magdalena Lilly Eriksson",
          "player_nickname": null,
          "jersey_number": 16,
          "country": {"id": 220, "name": "Sweden"},
          "cards": [...],
          "positions": [{"position": "Left Center Back", "start_reason": "Starting XI", ...}]
        }, ...
      ]
    },
    { ... second team ... }
  ]

Output player schema (minimal, StatsBomb-only):
  {
    "id": "sb_4633",
    "name": "Magdalena Lilly Eriksson",
    "nickname": "Magdalena Eriksson",
    "nationality": "Sweden",
    "positions": ["Left Center Back"],
    "source": "statsbomb",
    "source_ids": {"statsbomb_id": "4633"},
    "teams_seen": ["Chelsea FCW"],
    "comps_seen": [],
    "matches_seen": ["sb_7298"]
  }

Output appearance schema:
  {
    "id": "sb_7298_4633",
    "player_id": "sb_4633",
    "match_id": "sb_7298",
    "team_id": 971,
    "team": "Chelsea FCW",
    "jersey_number": 16,
    "positions": ["Left Center Back"],
    "started": true,
    "source": "statsbomb"
  }
"""

import json
import os
from pathlib import Path
from collections import defaultdict


def get_primary_position(positions: list) -> list:
    """Extract list of unique position names from StatsBomb positions array."""
    seen = set()
    result = []
    for p in positions:
        pos_name = p.get("position", "")
        if pos_name and pos_name not in seen:
            seen.add(pos_name)
            result.append(pos_name)
    return result


def player_started(positions: list) -> bool:
    """Return True if any position has start_reason = 'Starting XI'."""
    return any(p.get("start_reason") == "Starting XI" for p in positions)


def process_lineup_file(lineup_path: Path, match_id_str: str,
                        comp_name: str = "") -> tuple:
    """Parse a lineup JSON file and return (players dict, appearances list)."""
    with open(lineup_path, encoding="utf-8") as f:
        lineup_data = json.load(f)

    players = {}
    appearances = []

    for team_entry in lineup_data:
        team_id = team_entry.get("team_id")
        team_name = team_entry.get("team_name", "")

        for player in team_entry.get("lineup", []):
            pid = player.get("player_id")
            pname = player.get("player_name", "")
            pnick = player.get("player_nickname")
            jersey = player.get("jersey_number")
            country_info = player.get("country", {})
            nationality = country_info.get("name", "")
            positions_raw = player.get("positions", [])
            pos_list = get_primary_position(positions_raw)
            started = player_started(positions_raw)

            player_key = f"sb_{pid}"

            # Build/merge player record
            if player_key not in players:
                players[player_key] = {
                    "id": player_key,
                    "name": pname,
                    "nickname": pnick,
                    "nationality": nationality,
                    "positions": list(pos_list),
                    "source": "statsbomb",
                    "source_ids": {"statsbomb_id": str(pid)},
                    "teams_seen": [team_name],
                    "comps_seen": [comp_name] if comp_name else [],
                    "matches_seen": [match_id_str],
                }
            else:
                existing = players[player_key]
                if team_name not in existing["teams_seen"]:
                    existing["teams_seen"].append(team_name)
                if comp_name and comp_name not in existing["comps_seen"]:
                    existing["comps_seen"].append(comp_name)
                if match_id_str not in existing["matches_seen"]:
                    existing["matches_seen"].append(match_id_str)
                for p in pos_list:
                    if p not in existing["positions"]:
                        existing["positions"].append(p)

            # Build appearance record
            appearances.append({
                "id": f"{match_id_str}_{player_key}",
                "player_id": player_key,
                "match_id": match_id_str,
                "team_id": team_id,
                "team": team_name,
                "jersey_number": jersey,
                "positions": pos_list,
                "started": started,
                "source": "statsbomb",
            })

    return players, appearances


def main():
    script_dir = Path(__file__).parent
    lineups_root = script_dir / "data" / "raw" / "statsbomb" / "lineups"
    players_out = script_dir / "data" / "players.ndjson"
    appearances_out = script_dir / "data" / "appearances.ndjson"

    if not lineups_root.exists():
        print(f"No lineup directory found at {lineups_root}")
        print("Create it and add StatsBomb lineup JSON files.")
        return

    all_players = {}
    all_appearances = []

    lineup_files = sorted(lineups_root.glob("*.json"))
    if not lineup_files:
        print(f"No JSON files found in {lineups_root}")
        return

    for lf in lineup_files:
        match_id = lf.stem  # filename without .json
        match_id_str = f"sb_{match_id}"
        print(f"  Processing lineup {lf.name}...")
        players, appearances = process_lineup_file(lf, match_id_str)

        for pid, player in players.items():
            if pid not in all_players:
                all_players[pid] = player
            else:
                # Merge
                existing = all_players[pid]
                for t in player["teams_seen"]:
                    if t not in existing["teams_seen"]:
                        existing["teams_seen"].append(t)
                for c in player["comps_seen"]:
                    if c not in existing["comps_seen"]:
                        existing["comps_seen"].append(c)
                for m in player["matches_seen"]:
                    if m not in existing["matches_seen"]:
                        existing["matches_seen"].append(m)
                for p in player["positions"]:
                    if p not in existing["positions"]:
                        existing["positions"].append(p)

        all_appearances.extend(appearances)

    # Write players.ndjson
    players_out.parent.mkdir(parents=True, exist_ok=True)
    with open(players_out, "w", encoding="utf-8") as f:
        for player in sorted(all_players.values(), key=lambda p: p["id"]):
            f.write(json.dumps(player, ensure_ascii=False) + "\n")
    print(f"\nWrote {len(all_players)} players → {players_out}")

    # Write appearances.ndjson
    with open(appearances_out, "w", encoding="utf-8") as f:
        for app in all_appearances:
            f.write(json.dumps(app, ensure_ascii=False) + "\n")
    print(f"Wrote {len(all_appearances)} appearances → {appearances_out}")


if __name__ == "__main__":
    main()
