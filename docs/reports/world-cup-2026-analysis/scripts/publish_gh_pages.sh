#!/usr/bin/env bash
# Publish the static WC 2026 report to GitHub Pages (gh-pages branch).
#
# Prerequisites:
#   - Git, push access to the remote (SSH key or credential helper).
#   - In the GitHub repo: Settings → Pages → Build and deployment → Source:
#       Branch: gh-pages, folder: / (root).
#
# Usage (from repo root or any cwd):
#   ./docs/reports/world-cup-2026-analysis/scripts/publish_gh_pages.sh
#
# Override remote or branch:
#   GITHUB_PAGES_REPO=git@github.com:you/report_test.git ./scripts/publish_gh_pages.sh
#   GITHUB_PAGES_BRANCH=gh-pages ./scripts/publish_gh_pages.sh
#
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
REPORT_DIR="$(cd "${SCRIPT_DIR}/.." && pwd)"
REPO="${GITHUB_PAGES_REPO:-https://github.com/shishiv30/report_test.git}"
BRANCH="${GITHUB_PAGES_BRANCH:-gh-pages}"

INDEX="${REPORT_DIR}/index.html"
CHART="${REPORT_DIR}/vendor/chart.umd.min.js"

for f in "$INDEX" "$CHART"; do
  if [[ ! -f "$f" ]]; then
    echo "error: missing $f — run build_report.mjs first" >&2
    exit 1
  fi
done

TMP="$(mktemp -d)"
cleanup() { rm -rf "$TMP"; }
trap cleanup EXIT

cd "$TMP"
git clone "$REPO" repo
cd repo

# Empty GitHub repos have no HEAD; existing Pages repos use branch $BRANCH.
# Fetch must not use refs/heads/$BRANCH:refs/heads/$BRANCH when that branch is
# already checked out (common when gh-pages is the default branch) — Git refuses.
if git ls-remote --heads origin "${BRANCH}" | grep -q .; then
  git fetch origin "refs/heads/${BRANCH}" --depth 1
  git checkout -B "${BRANCH}" "origin/${BRANCH}"
elif git rev-parse --verify HEAD >/dev/null 2>&1; then
  git checkout -B "${BRANCH}"
else
  git checkout --orphan "${BRANCH}"
  git rm -rf . 2>/dev/null || true
fi

# Replace site contents with the report only (keeps repo history on gh-pages).
find . -mindepth 1 -maxdepth 1 ! -name '.git' -exec rm -rf {} +

cp "$INDEX" ./index.html
mkdir -p vendor
cp "$CHART" ./vendor/chart.umd.min.js

# Avoid Jekyll touching paths; harmless for this site.
touch .nojekyll

git add index.html vendor/chart.umd.min.js .nojekyll
if git diff --staged --quiet; then
  echo "No changes to commit; gh-pages is already up to date."
  exit 0
fi

git config user.email "${GIT_AUTHOR_EMAIL:-github-pages-publish@local}"
git config user.name "${GIT_AUTHOR_NAME:-gh-pages publish}"
git commit -m "Update WC 2026 report ($(date -u +%Y-%m-%dT%H:%MZ))"
git push origin "HEAD:${BRANCH}"

echo "Pushed to ${REPO} branch ${BRANCH}"
echo "Site URL (after Pages is enabled): https://shishiv30.github.io/report_test/"
