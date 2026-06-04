#!/usr/bin/env python3
"""
Generate wiki markdown tables under wiki/interests/soccer/data/tournaments/ —
one page per (competition, season): `world-cup-{year}.md` for men's finals years,
`{league-slug}-{season}.md` for top-five league seasons (e.g. premier-league-2016-17.md).

Reads:
  - `soccer-data-pipeline/data/matches.ndjson` (primary; StatsBomb sample, includes WC 2018)
  - `soccer-data-pipeline/data/world_cup_supplement.ndjson` if present (openfootball worldcup.json)
  - `soccer-data-pipeline/data/euro_supplement.ndjson` if present (openfootball euro.json)

Run from anywhere:
  python3 soccer-data-pipeline/scripts/generate_wiki_tables.py
"""

from __future__ import annotations

import json
import re
import shutil
from collections import defaultdict
from datetime import date, datetime
from pathlib import Path
from typing import Any, Dict, List, Optional, Tuple

SCRIPT_DIR = Path(__file__).resolve().parent
PIPELINE_ROOT = SCRIPT_DIR.parent
REPO_ROOT = PIPELINE_ROOT.parent
MATCHES_NDJSON = PIPELINE_ROOT / "data" / "matches.ndjson"
WORLD_CUP_SUPPLEMENT = PIPELINE_ROOT / "data" / "world_cup_supplement.ndjson"
EURO_SUPPLEMENT = PIPELINE_ROOT / "data" / "euro_supplement.ndjson"
WIKI_DATA = REPO_ROOT / "wiki" / "interests" / "soccer" / "data"

# National-team finals: wiki path (no .md) per (competition, season).
TOURNAMENT_REL: Dict[Tuple[str, str], str] = {
    **{("FIFA World Cup", str(y)): f"tournaments/world-cup-{y}" for y in range(1990, 2027, 4)},
    **{
        ("UEFA European Championship", "2020"): "tournaments/uefa-euro-2020",
        ("UEFA European Championship", "2024"): "tournaments/uefa-euro-2024",
        ("UEFA European Championship", "2028"): "tournaments/uefa-euro-2028",
    },
}

LEAGUE_SLUGS = {
    "Premier League": "premier-league",
    "La Liga": "la-liga",
    "Bundesliga": "bundesliga",
    "Serie A": "serie-a",
    "Ligue 1": "ligue-1",
}

MIN_MATCHES_FOR_LEAGUE_PAGE = 1  # skip only truly empty partitions


def season_to_slug(season: str) -> str:
    """2016/17 -> 2016-17 ; 2018 stays 2018 for edge cases."""
    s = season.strip()
    if "/" in s:
        a, b = s.split("/", 1)
        return f"{a.strip()}-{b.strip()}"
    return s.replace("/", "-")


def is_tournament(competition: str, season: str) -> bool:
    return (competition, season) in TOURNAMENT_REL


def league_rel_path(competition: str, season: str) -> str:
    """Path under wiki/.../data/ (no .md): tournaments/{league}-{season}."""
    slug = LEAGUE_SLUGS.get(competition)
    if not slug:
        slug = _slugify(competition)
    return f"tournaments/{slug}-{season_to_slug(season)}"


def _slugify(name: str) -> str:
    s = name.lower()
    s = re.sub(r"[^a-z0-9]+", "-", s)
    return s.strip("-") or "competition"


def parse_sort_key(date_str: str) -> Tuple:
    """Best-effort sort key for match dates."""
    d = date_str.strip()
    if not d:
        return (9999, 12, 31)
    for fmt in ("%Y-%m-%d", "%d/%m/%Y", "%Y/%m/%d"):
        try:
            dt = datetime.strptime(d, fmt)
            return (dt.year, dt.month, dt.day)
        except ValueError:
            pass
    # e.g. 16-08-12 (ambiguous) — sort as string
    return (0, 0, d)


def load_matches() -> List[Dict[str, Any]]:
    out: List[Dict[str, Any]] = []
    paths = [MATCHES_NDJSON]
    if WORLD_CUP_SUPPLEMENT.is_file():
        paths.append(WORLD_CUP_SUPPLEMENT)
    if EURO_SUPPLEMENT.is_file():
        paths.append(EURO_SUPPLEMENT)
    for path in paths:
        with open(path, encoding="utf-8") as f:
            for line in f:
                line = line.strip()
                if not line:
                    continue
                out.append(json.loads(line))
    return out


def partition_matches(
    matches: List[Dict[str, Any]],
) -> Dict[Tuple[str, str], List[Dict[str, Any]]]:
    buckets: Dict[Tuple[str, str], List[Dict[str, Any]]] = defaultdict(list)
    seen_ids: set = set()
    for m in matches:
        mid = m.get("id")
        if mid in seen_ids:
            continue
        seen_ids.add(mid)
        comp = m.get("competition") or ""
        sea = m.get("season") or ""
        buckets[(comp, sea)].append(m)
    return buckets


def scores(m: Dict[str, Any]) -> Tuple[Optional[int], Optional[int]]:
    hs, aws = m.get("home_score"), m.get("away_score")
    try:
        h = int(hs) if hs is not None else None
    except (TypeError, ValueError):
        h = None
    try:
        a = int(aws) if aws is not None else None
    except (TypeError, ValueError):
        a = None
    return h, a


def compute_standings(matches: List[Dict[str, Any]]) -> List[Dict[str, Any]]:
    """Round-robin style table from match list."""
    teams: Dict[str, Dict[str, int]] = {}

    def ensure(t: str) -> Dict[str, int]:
        if t not in teams:
            teams[t] = {"P": 0, "W": 0, "D": 0, "L": 0, "GF": 0, "GA": 0}
        return teams[t]

    for m in matches:
        home, away = m.get("home_team") or "", m.get("away_team") or ""
        if not home or not away:
            continue
        h, a = scores(m)
        if h is None or a is None:
            continue
        th, ta = ensure(home), ensure(away)
        th["P"] += 1
        ta["P"] += 1
        th["GF"] += h
        th["GA"] += a
        ta["GF"] += a
        ta["GA"] += h
        if h > a:
            th["W"] += 1
            ta["L"] += 1
        elif a > h:
            ta["W"] += 1
            th["L"] += 1
        else:
            th["D"] += 1
            ta["D"] += 1

    rows = []
    for name, s in teams.items():
        gd = s["GF"] - s["GA"]
        pts = s["W"] * 3 + s["D"]
        rows.append(
            {
                "team": name,
                "P": s["P"],
                "W": s["W"],
                "D": s["D"],
                "L": s["L"],
                "GF": s["GF"],
                "GA": s["GA"],
                "GD": gd,
                "Pts": pts,
            }
        )
    rows.sort(key=lambda r: (-r["Pts"], -r["GD"], -r["GF"], r["team"]))
    for i, r in enumerate(rows, start=1):
        r["rank"] = i
    return rows


def esc_cell(s: str) -> str:
    return str(s).replace("|", "\\|")


def render_league_page(
    competition: str,
    season: str,
    matches: List[Dict[str, Any]],
    today: str,
) -> str:
    standings = compute_standings(matches)
    n = len(matches)
    tag = LEAGUE_SLUGS.get(competition, _slugify(competition))

    lines = [
        "---",
        "type: knowledge",
        f"created: {today}",
        f"updated: {today}",
        "sources: 1",
        f"tags: [soccer, data, {tag}]",
        "---",
        "",
        f"# {competition} {season}",
        "",
        f"_Generated from `soccer-data-pipeline/data/matches.ndjson` on {today}. Regenerate with `python3 scripts/generate_wiki_tables.py`._",
        "",
        "## Standings",
        "",
        "| # | Club | P | W | D | L | GF | GA | GD | Pts |",
        "|---|------|---|---|---|---|----|----|----|-----|",
    ]
    for r in standings:
        lines.append(
            f"| {r['rank']} | {esc_cell(r['team'])} | {r['P']} | {r['W']} | {r['D']} | {r['L']} | "
            f"{r['GF']} | {r['GA']} | {r['GD']:+d} | {r['Pts']} |"
        )

    sorted_m = sorted(
        matches,
        key=lambda m: (parse_sort_key(m.get("date") or ""), m.get("home_team") or ""),
    )
    lines.extend(["", f"## Matches ({n})", "", "| Date | Home | Score | Away |", "|------|------|-------|------|"])
    for m in sorted_m:
        h, a = scores(m)
        sc = f"{h}-{a}" if h is not None and a is not None else "—"
        lines.append(
            f"| {esc_cell(str(m.get('date') or ''))} | {esc_cell(str(m.get('home_team') or ''))} | "
            f"{sc} | {esc_cell(str(m.get('away_team') or ''))} |"
        )
    lines.append("")
    return "\n".join(lines)


def render_tournament_page(
    competition: str,
    season: str,
    matches: List[Dict[str, Any]],
    today: str,
) -> str:
    n = len(matches)
    # Group by stage
    by_stage: Dict[str, List[Dict[str, Any]]] = defaultdict(list)
    for m in matches:
        st = m.get("stage") or "Other"
        by_stage[st].append(m)

    stage_order = [
        "Group Stage",
        "Round of 32",
        "Round of 16",
        "Quarter-final",
        "Semi-final",
        "3rd Place Final",
        "Final",
    ]
    ordered_stages = []
    for s in stage_order:
        if s in by_stage:
            ordered_stages.append(s)
    for s in sorted(by_stage.keys()):
        if s not in ordered_stages:
            ordered_stages.append(s)

    if competition == "FIFA World Cup":
        tags = "tags: [soccer, data, world-cup, tournament]"
        prologue = (
            f"_Generated on {today}. Match rows merge `data/matches.ndjson` (StatsBomb where available) and "
            f"`data/world_cup_supplement.ndjson` ([openfootball/worldcup.json](https://github.com/openfootball/worldcup.json), CC0). "
            f"Knockout sections use normalized `stage` labels; no league table._"
        )
    else:
        tags = "tags: [soccer, data, uefa-euro, tournament]"
        base = (
            f"_Generated on {today}. Source: `data/euro_supplement.ndjson` "
            f"([openfootball/euro.json](https://github.com/openfootball/euro.json), CC0). "
            f"Knockouts use normalized `stage` labels; no league table."
        )
        if season == "2028":
            prologue = base + " **2028** rows may be provisional until UEFA confirms the draw and results._"
        else:
            prologue = base + "_"

    lines = [
        "---",
        "type: knowledge",
        f"created: {today}",
        f"updated: {today}",
        "sources: 1",
        tags,
        "---",
        "",
        f"# {competition} ({season})",
        "",
        prologue,
        "",
    ]

    for st in ordered_stages:
        ms = by_stage[st]
        ms.sort(key=lambda m: (parse_sort_key(m.get("date") or ""), m.get("home_team") or ""))
        lines.extend([f"## {st}", "", "| Date | Home | Score | Away |", "|------|------|-------|------|"])
        for m in ms:
            h, a = scores(m)
            sc = f"{h}-{a}" if h is not None and a is not None else "—"
            lines.append(
                f"| {esc_cell(str(m.get('date') or ''))} | {esc_cell(str(m.get('home_team') or ''))} | "
                f"{sc} | {esc_cell(str(m.get('away_team') or ''))} |"
            )
        lines.append("")

    lines.append(f"_Total matches: {n}._\n")
    return "\n".join(lines)


def main() -> None:
    if not MATCHES_NDJSON.is_file():
        raise SystemExit(f"Missing {MATCHES_NDJSON}")

    today = date.today().isoformat()
    matches = load_matches()
    buckets = partition_matches(matches)

    if WIKI_DATA.exists():
        shutil.rmtree(WIKI_DATA)
    WIKI_DATA.mkdir(parents=True)

    generated: List[Tuple[str, str, str]] = []  # title, rel_path_no_md, kind

    for (competition, season), ms in sorted(buckets.items(), key=lambda x: (x[0][0] or "", x[0][1] or "")):
        if not ms:
            print(f"  skip empty: {competition!r} {season!r}")
            continue

        if is_tournament(competition, season):
            rel = TOURNAMENT_REL.get((competition, season))
            if not rel:
                print(f"  skip unmapped tournament: {competition!r} {season!r}")
                continue
            body = render_tournament_page(competition, season, ms, today)
            out = WIKI_DATA / f"{rel}.md"
            out.parent.mkdir(parents=True, exist_ok=True)
            out.write_text(body, encoding="utf-8")
            title = f"{competition} ({season})"
            generated.append((title, rel, "tournament"))
            print(f"  wrote tournament {rel}.md ({len(ms)} matches)")
            continue

        if len(ms) < MIN_MATCHES_FOR_LEAGUE_PAGE:
            print(f"  skip low count {len(ms)}: {competition!r} {season!r}")
            continue

        rel = league_rel_path(competition, season)
        body = render_league_page(competition, season, ms, today)
        out = WIKI_DATA / f"{rel}.md"
        out.parent.mkdir(parents=True, exist_ok=True)
        out.write_text(body, encoding="utf-8")
        title = f"{competition} {season}"
        generated.append((title, rel, "league"))
        print(f"  wrote league {rel}.md ({len(ms)} matches)")

    # Fix index league grouping: rebuild write_index with cleaner structure
    index_body = build_index_markdown(generated, today)
    (WIKI_DATA / "_index.md").write_text(index_body, encoding="utf-8")
    print(f"\n  wrote _index.md ({len(generated)} data pages)")
    print(f"  output root: {WIKI_DATA}")


def build_index_markdown(
    generated: List[Tuple[str, str, str]],
    today: str,
) -> str:
    leagues = [(t, p) for t, p, k in generated if k == "league"]
    tours = [(t, p) for t, p, k in generated if k == "tournament"]

    # Group leagues by competition name
    by_comp: Dict[str, List[Tuple[str, str]]] = defaultdict(list)
    for title, rel in leagues:
        # title = "Premier League 2024/25"
        segs = title.rsplit(" ", 1)
        if len(segs) == 2 and "/" in segs[1]:
            comp, sea = segs[0], segs[1]
        else:
            comp, sea = title, ""
        by_comp[comp].append((sea, rel))

    lines = [
        "---",
        "type: knowledge",
        f"created: {today}",
        f"updated: {today}",
        "sources: 1",
        "tags: [soccer, data, index]",
        "---",
        "",
        "# Soccer data tables",
        "",
        "Auto-generated pages live in **[`tournaments/`](tournaments/)**: "
        "`world-cup-{year}.md`, `uefa-euro-{year}.md`, and `{league}-{season}.md` for the top five leagues. "
        "Leagues + WC 2018: `data/matches.ndjson`. Older World Cups: `build_world_cup_supplement.py`. "
        "UEFA Euros (2020 / 2024 / 2028): `build_euro_supplement.py`. Re-run:",
        "",
        "```bash",
        "cd soccer-data-pipeline",
        "python3 scripts/build_world_cup_supplement.py   # optional: openfootball worldcup.json",
        "python3 scripts/build_euro_supplement.py      # optional: openfootball euro.json",
        "python3 scripts/generate_wiki_tables.py",
        "```",
        "",
        "## Leagues",
        "",
    ]

    for comp in sorted(by_comp.keys()):
        lines.append(f"### {comp}")
        lines.append("")
        for sea, rel in sorted(by_comp[comp], key=lambda x: x[0]):
            label = f"{comp} {sea}" if sea else comp
            lines.append(f"- [{label}]({rel}.md)")
        lines.append("")

    lines.extend(["## International tournaments", "", "### FIFA World Cup", ""])
    wc_links = [(t, p) for t, p in tours if t.startswith("FIFA World Cup")]
    for title, rel in sorted(wc_links, key=lambda x: x[0]):
        lines.append(f"- [{title}]({rel}.md)")
    lines.extend(["", "### UEFA European Championship", ""])
    euro_links = [(t, p) for t, p in tours if "European Championship" in t]
    for title, rel in sorted(euro_links, key=lambda x: x[0]):
        lines.append(f"- [{title}]({rel}.md)")
    other_t = [(t, p) for t, p in tours if (t, p) not in wc_links and (t, p) not in euro_links]
    if other_t:
        lines.extend(["", "### Other", ""])
        for title, rel in sorted(other_t, key=lambda x: x[0]):
            lines.append(f"- [{title}]({rel}.md)")
    lines.append("")
    return "\n".join(lines)


if __name__ == "__main__":
    main()
