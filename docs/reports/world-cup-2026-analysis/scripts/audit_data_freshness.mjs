#!/usr/bin/env node
/**
 * Read-only freshness / coverage audit for world-cup-2026-analysis data artifacts.
 * Run from repo root: node docs/reports/world-cup-2026-analysis/scripts/audit_data_freshness.mjs
 */
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA = path.join(__dirname, "..", "data");

function readJson(p) {
  try {
    return JSON.parse(fs.readFileSync(p, "utf8"));
  } catch {
    return null;
  }
}

function main() {
  const lines = [];
  const missingPath = path.join(DATA, "missing_player_report.json");
  const m = readJson(missingPath);
  if (!m) {
    lines.push(`[missing] ${missingPath} not readable — run build_report.mjs first.`);
  } else {
    lines.push(
      `[coverage] players=${m.totals?.players ?? "?"} stillMissing=${m.totals?.stillMissing ?? "?"} layered=${m.totals?.layered ?? "?"} wikiSnippet=${m.totals?.wikiSnippet ?? "?"}`
    );
  }

  for (const name of ["ucl_recent_snapshot.json", "uefa_competitions_snapshot.json"]) {
    const p = path.join(DATA, name);
    if (!fs.existsSync(p)) {
      lines.push(`[snapshot] ${name} absent (build uses static ucl_recent.mjs / uefa_competitions.mjs).`);
    } else {
      const j = readJson(p);
      if (j?.error) lines.push(`[snapshot] ${name} has error field — build will ignore.`);
      else lines.push(`[snapshot] ${name} generatedAt=${j?.generatedAt ?? "?"}`);
    }
  }

  const teamPath = path.join(DATA, "team_aggregate.json");
  const team = readJson(teamPath);
  if (Array.isArray(team)) {
    const weak = team
      .filter((t) => typeof t.weakRatio === "number" && t.weakRatio > 0.25)
      .map((t) => `${t.country}:${t.weakRatio}`)
      .join(", ");
    lines.push(weak ? `[weakRatio>0.25] ${weak}` : "[weakRatio>0.25] none");
    const t0 = team[0];
    if (t0 && !t0.dataScoreBreakdown) {
      lines.push("[teamAgg] dataScoreBreakdown missing — rebuild with latest build_report.mjs.");
    }
  } else {
    lines.push(`[team_agg] ${teamPath} missing or invalid.`);
  }

  const cachePath = path.join(DATA, "wiki_player_cache.json");
  const wikiCache = readJson(cachePath);
  if (wikiCache && typeof wikiCache === "object" && !Array.isArray(wikiCache)) {
    const players = readJson(path.join(DATA, "players_enriched.json"));
    const modeledSlugs = Array.isArray(players)
      ? new Set(players.map((p) => p.wikiSlug).filter(Boolean))
      : null;
    let splitRows = 0;
    let missingBlend = 0;
    let modeledMissingBlend = 0;
    for (const [slug, v] of Object.entries(wikiCache)) {
      if (!v || v.error || v.source !== "split_2025_26") continue;
      splitRows += 1;
      if (!Object.prototype.hasOwnProperty.call(v, "blendCal2026")) {
        missingBlend += 1;
        if (modeledSlugs?.has(slug)) modeledMissingBlend += 1;
      }
    }
    if (splitRows > 0) {
      const pct = Math.round((missingBlend / splitRows) * 1000) / 10;
      lines.push(
        `[wiki_cache] split_2025_26 rows=${splitRows} missing blendCal2026 key=${missingBlend} (${pct}%); modeled missing=${modeledMissingBlend} (stale modeled rows may skip 0.65/0.35 blend until refetch)`
      );
    } else {
      lines.push("[wiki_cache] no split_2025_26 rows in wiki_player_cache.json (or file missing)");
    }
  } else {
    lines.push(`[wiki_cache] ${cachePath} missing or not an object`);
  }

  console.log(lines.join("\n"));
}

main();
