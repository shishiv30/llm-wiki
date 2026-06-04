"""
query.py — Interactive CLI for exploring the soccer dataset
────────────────────────────────────────────────────────────
Usage examples:

  # Player lookup
  python scripts/query.py player "Messi"
  python scripts/query.py player "Ronaldo" --full

  # Match lookup
  python scripts/query.py match "Argentina" "France" 2022
  python scripts/query.py matches --competition "UEFA Champions League" --season "2021"

  # Top scorers
  python scripts/query.py top-scorers --competition "FIFA World Cup" --limit 20

  # Head-to-head
  python scripts/query.py h2h "Barcelona" "Real Madrid"

  # Export a player's match history as JSON
  python scripts/query.py player-history "Messi" --out messi_history.json
"""

import argparse
import json
import re
import unicodedata
from pathlib import Path
from collections import defaultdict

DATA_DIR = Path(__file__).parent.parent / "data"


# ── Data loading ──────────────────────────────────────────────────────────────

def load_ndjson(path: Path) -> list:
    if not path.exists():
        print(f"⚠  {path.name} not found. Run the pipeline first.")
        return []
    with open(path) as f:
        return [json.loads(line) for line in f if line.strip()]


def norm(s: str) -> str:
    s = unicodedata.normalize("NFD", s)
    s = "".join(c for c in s if unicodedata.category(c) != "Mn")
    return re.sub(r"\s+", " ", s.lower().strip())


# ── Commands ──────────────────────────────────────────────────────────────────

def cmd_player(args):
    players = load_ndjson(DATA_DIR / "players.ndjson")
    query   = norm(args.name)
    found   = [p for p in players if query in norm(p.get("name",""))]

    if not found:
        print(f"No players found matching '{args.name}'")
        return

    for p in found[:5]:
        print(f"\n{'━'*50}")
        print(f"  {p['name']}  [{p['id']}]")
        print(f"{'━'*50}")
        print(f"  Nationality:    {p.get('nationality','—')}")
        print(f"  Birth date:     {p.get('birth_date','—')}")
        print(f"  Positions:      {', '.join(p.get('positions',[]) or ['—'])}")
        print(f"  Foot:           {p.get('foot','—')}")
        print(f"  Height:         {p.get('height_cm','—')} cm")
        print(f"  Market value:   €{p.get('market_value',0):,}" if p.get('market_value') else "  Market value:   —")
        print(f"  Current club:   {p.get('current_club','—')}")

        cs = p.get("career_summary") or {}
        if cs:
            print(f"\n  Career summary (from match data):")
            print(f"    Appearances: {cs.get('total_appearances',0)}")
            print(f"    Goals:       {cs.get('total_goals',0)}")
            print(f"    Assists:     {cs.get('total_assists',0)}")
            print(f"    Yellow cards:{cs.get('total_yellow_cards',0)}")
            print(f"    Competitions: {', '.join(cs.get('competitions',[]))}")

        if args.full:
            print(f"\n  Season stats ({len(p.get('season_stats',[]))} entries):")
            for s in sorted(p.get("season_stats",[]), key=lambda x: x.get("season",""), reverse=True)[:10]:
                g = s.get("goals","?")
                a = s.get("assists","?")
                xg = s.get("xg","?")
                print(f"    {s.get('season','?')} | {s.get('league','?'):<30} | {s.get('team','?'):<25} | G:{g} A:{a} xG:{xg}")

        print(f"\n  Source IDs: {p.get('source_ids',{})}")


def cmd_matches(args):
    matches = load_ndjson(DATA_DIR / "matches.ndjson")

    filtered = matches
    if args.competition:
        q = norm(args.competition)
        filtered = [m for m in filtered if q in norm(m.get("competition",""))]
    if args.season:
        filtered = [m for m in filtered if args.season in m.get("season","")]
    if args.team:
        q = norm(args.team)
        filtered = [m for m in filtered if q in norm(m.get("home_team","")) or q in norm(m.get("away_team",""))]

    print(f"\n{len(filtered)} matches found")
    for m in sorted(filtered, key=lambda x: x.get("date",""))[:args.limit]:
        xg_h = f"xG:{m['home_xg']:.2f}" if m.get("home_xg") is not None else ""
        xg_a = f"xG:{m['away_xg']:.2f}" if m.get("away_xg") is not None else ""
        print(f"  {m.get('date','?')}  {m.get('home_team','?'):>25} {m.get('home_score','?')}-{m.get('away_score','?')} {m.get('away_team','?'):<25}  {xg_h}  {xg_a}  [{m.get('competition','')}]")


def cmd_top_scorers(args):
    appearances = load_ndjson(DATA_DIR / "appearances.ndjson")

    filtered = appearances
    if args.competition:
        q = norm(args.competition)
        filtered = [a for a in filtered if q in norm(a.get("competition",""))]
    if args.season:
        filtered = [a for a in filtered if args.season in a.get("season","")]

    totals = defaultdict(lambda: {"name":"","goals":0,"assists":0,"apps":0})
    for a in filtered:
        pid = a["player_id"]
        totals[pid]["name"] = a.get("player_name","?")
        totals[pid]["goals"]   += a.get("goals",0) or 0
        totals[pid]["assists"] += a.get("assists",0) or 0
        totals[pid]["apps"]    += 1

    ranked = sorted(totals.values(), key=lambda x: x["goals"], reverse=True)
    comp_label = args.competition or "all competitions"
    print(f"\nTop {args.limit} scorers — {comp_label}\n")
    print(f"  {'Name':<30} {'Goals':>6} {'Assists':>8} {'Apps':>6}")
    print(f"  {'─'*30} {'─'*6} {'─'*8} {'─'*6}")
    for r in ranked[:args.limit]:
        print(f"  {r['name']:<30} {r['goals']:>6} {r['assists']:>8} {r['apps']:>6}")


def cmd_h2h(args):
    matches = load_ndjson(DATA_DIR / "matches.ndjson")
    t1, t2 = norm(args.team1), norm(args.team2)

    h2h = [m for m in matches
           if (t1 in norm(m.get("home_team","")) and t2 in norm(m.get("away_team","")))
           or (t2 in norm(m.get("home_team","")) and t1 in norm(m.get("away_team","")))]

    if not h2h:
        print(f"No head-to-head matches found between '{args.team1}' and '{args.team2}'")
        return

    print(f"\nHead-to-head: {args.team1} vs {args.team2} — {len(h2h)} matches\n")
    wins1 = draws = wins2 = 0
    for m in sorted(h2h, key=lambda x: x.get("date","")):
        w = m.get("winner","")
        if t1 in norm(w):   wins1 += 1
        elif t2 in norm(w): wins2 += 1
        else:                draws += 1
        xg = f"  (xG: {m['home_xg']:.2f}–{m['away_xg']:.2f})" if m.get("home_xg") is not None else ""
        print(f"  {m.get('date','?')}  {m.get('home_team',''):>25} {m.get('home_score','?')}-{m.get('away_score','?')} {m.get('away_team',''):<25}  [{m.get('competition','')}]{xg}")

    print(f"\n  Record: {args.team1} {wins1}W–{draws}D–{wins2}L vs {args.team2}")


def cmd_player_history(args):
    players     = load_ndjson(DATA_DIR / "players.ndjson")
    appearances = load_ndjson(DATA_DIR / "appearances.ndjson")
    matches_map = {m["id"]: m for m in load_ndjson(DATA_DIR / "matches.ndjson")}

    query = norm(args.name)
    found = [p for p in players if query in norm(p.get("name",""))]
    if not found:
        print(f"No player found matching '{args.name}'")
        return

    player = found[0]
    pid    = player["id"]
    apps   = [a for a in appearances if a["player_id"] == pid]

    history = []
    for a in sorted(apps, key=lambda x: x.get("date","")):
        m = matches_map.get(a["match_id"], {})
        history.append({
            "date":        a.get("date",""),
            "competition": a.get("competition",""),
            "season":      a.get("season",""),
            "team":        a.get("team",""),
            "vs":          m.get("away_team","") if norm(m.get("home_team","")) == norm(a.get("team","")) else m.get("home_team",""),
            "score":       f"{m.get('home_score','?')}-{m.get('away_score','?')}",
            "goals":       a.get("goals",0),
            "assists":     a.get("assists",0),
            "yellow_cards":a.get("yellow_cards",0),
            "red_cards":   a.get("red_cards",0),
        })

    out = {
        "player":  player,
        "matches": history,
    }

    if args.out:
        with open(args.out, "w") as f:
            json.dump(out, f, indent=2, default=str)
        print(f"Saved {player['name']}'s history ({len(history)} matches) → {args.out}")
    else:
        print(json.dumps(out, indent=2, default=str))


# ── CLI entry point ───────────────────────────────────────────────────────────

def main():
    p = argparse.ArgumentParser(description="Soccer dataset query tool")
    sub = p.add_subparsers(dest="cmd")

    # player
    sp = sub.add_parser("player")
    sp.add_argument("name")
    sp.add_argument("--full", action="store_true")

    # matches
    sm = sub.add_parser("matches")
    sm.add_argument("--competition", default="")
    sm.add_argument("--season", default="")
    sm.add_argument("--team", default="")
    sm.add_argument("--limit", type=int, default=30)

    # top-scorers
    st = sub.add_parser("top-scorers")
    st.add_argument("--competition", default="")
    st.add_argument("--season", default="")
    st.add_argument("--limit", type=int, default=20)

    # h2h
    sh = sub.add_parser("h2h")
    sh.add_argument("team1")
    sh.add_argument("team2")

    # player-history
    sph = sub.add_parser("player-history")
    sph.add_argument("name")
    sph.add_argument("--out", default="")

    args = p.parse_args()
    dispatch = {
        "player":         cmd_player,
        "matches":        cmd_matches,
        "top-scorers":    cmd_top_scorers,
        "h2h":            cmd_h2h,
        "player-history": cmd_player_history,
    }
    if args.cmd in dispatch:
        dispatch[args.cmd](args)
    else:
        p.print_help()


if __name__ == "__main__":
    main()
