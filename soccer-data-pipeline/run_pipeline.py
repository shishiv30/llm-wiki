"""
run_pipeline.py
────────────────
Master orchestrator. Runs all pipeline steps in order.
Skips a step if its output file already exists (re-run with --force to redo).

Usage:
  python run_pipeline.py                # Run all missing steps
  python run_pipeline.py --force        # Re-run everything
  python run_pipeline.py --steps 1,2,6 # Run only specific steps
  python run_pipeline.py --from 3       # Run steps 3 onwards

Steps:
  1. Fetch StatsBomb open data       (free, fast ~20 min)
  2. Fetch FBref player season stats (slow ~60 min, rate-limited)
  3. Fetch Understat xG data         (fast ~10 min)
  4. Fetch Football-Data.co.uk CSVs  (fast ~5 min)
  5. Fetch Transfermarkt values      (medium ~15 min)
  6. Build unified player database
  7. Build unified match database
  8. Link players ↔ matches
"""

import argparse
import subprocess
import sys
import time
from pathlib import Path

SCRIPT_DIR = Path(__file__).parent / "scripts"
DATA_DIR   = Path(__file__).parent / "data"

STEPS = [
    {
        "num":    1,
        "name":   "StatsBomb open data",
        "script": "01_fetch_statsbomb.py",
        "outputs": ["matches_statsbomb.ndjson", "players_statsbomb.ndjson", "appearances_statsbomb.ndjson"],
    },
    {
        "num":    2,
        "name":   "FBref player season stats",
        "script": "02_fetch_fbref.py",
        "outputs": ["players_fbref.ndjson"],
    },
    {
        "num":    3,
        "name":   "Understat xG data",
        "script": "03_fetch_understat.py",
        "outputs": ["players_understat.ndjson", "matches_understat.ndjson"],
    },
    {
        "num":    4,
        "name":   "Football-Data.co.uk CSVs",
        "script": "04_fetch_football_data_uk.py",
        "outputs": ["matches_footballdata.ndjson"],
    },
    {
        "num":    5,
        "name":   "Transfermarkt player values",
        "script": "05_fetch_transfermarkt.py",
        "outputs": ["players_transfermarkt.ndjson"],
    },
    {
        "num":    6,
        "name":   "Build unified player database",
        "script": "06_build_players.py",
        "outputs": ["players.ndjson"],
    },
    {
        "num":    7,
        "name":   "Build unified match database",
        "script": "07_build_matches.py",
        "outputs": ["matches.ndjson"],
    },
    {
        "num":    8,
        "name":   "Link players ↔ matches",
        "script": "08_link_players_matches.py",
        "outputs": ["appearances.ndjson"],
    },
]


def all_outputs_exist(step: dict) -> bool:
    return all((DATA_DIR / out).exists() for out in step["outputs"])


def run_step(step: dict) -> bool:
    script = SCRIPT_DIR / step["script"]
    print(f"\n{'─'*50}")
    print(f"  Step {step['num']}: {step['name']}")
    print(f"{'─'*50}")
    t0 = time.time()
    result = subprocess.run([sys.executable, str(script)], check=False)
    elapsed = time.time() - t0
    if result.returncode == 0:
        print(f"  ✅ Completed in {elapsed/60:.1f} min")
        return True
    else:
        print(f"  ❌ Failed (exit code {result.returncode}) after {elapsed/60:.1f} min")
        return False


def main():
    parser = argparse.ArgumentParser(description="Soccer data pipeline orchestrator")
    parser.add_argument("--force",   action="store_true", help="Re-run even if outputs exist")
    parser.add_argument("--steps",   type=str, help="Comma-separated step numbers to run")
    parser.add_argument("--from",    dest="from_step", type=int, help="Run from step N onwards")
    args = parser.parse_args()

    # Filter steps
    if args.steps:
        wanted = set(int(x) for x in args.steps.split(","))
        steps_to_run = [s for s in STEPS if s["num"] in wanted]
    elif args.from_step:
        steps_to_run = [s for s in STEPS if s["num"] >= args.from_step]
    else:
        steps_to_run = STEPS

    print("╔══════════════════════════════════════════╗")
    print("║   Soccer Data Pipeline — Full Run        ║")
    print("╚══════════════════════════════════════════╝")
    print(f"\n  {len(steps_to_run)} steps queued")
    print(f"  Force mode: {'yes' if args.force else 'no (skipping steps with existing output)'}\n")

    t_start = time.time()
    results = []

    for step in steps_to_run:
        if not args.force and all_outputs_exist(step):
            print(f"  ⏭  Step {step['num']} ({step['name']}) — output exists, skipping")
            results.append((step["num"], "skipped"))
            continue
        ok = run_step(step)
        results.append((step["num"], "ok" if ok else "FAILED"))
        if not ok:
            print(f"\n  ⚠  Step {step['num']} failed — stopping pipeline.")
            break

    total = time.time() - t_start
    print(f"\n{'═'*50}")
    print(f"  Pipeline finished in {total/60:.1f} min")
    for num, status in results:
        icon = "✅" if status == "ok" else ("⏭" if status == "skipped" else "❌")
        print(f"  {icon} Step {num}: {status}")

    # Show data directory summary
    print(f"\n  Output files in {DATA_DIR.name}/:")
    for f in sorted(DATA_DIR.glob("*.ndjson")) + sorted(DATA_DIR.glob("*.json")):
        size_mb = f.stat().st_size / 1e6
        lines = sum(1 for _ in open(f, "rb"))
        print(f"    {f.name:<45} {size_mb:>6.1f} MB  {lines:>8,} lines")
    print(f"{'═'*50}")


if __name__ == "__main__":
    main()
