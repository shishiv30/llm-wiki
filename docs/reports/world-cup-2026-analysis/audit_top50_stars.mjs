#!/usr/bin/env node
/**
 * Cross-check a fixed “top 50 active stars” name list against data/players_enriched.json
 * (17 modeled national teams: `NT_PAGES` in build_report.mjs). Regenerates data/TOP50_STARS_AUDIT.md.
 *
 * Run: node docs/reports/world-cup-2026-analysis/audit_top50_stars.mjs
 */
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { STAR_ANCHORS, foldStarName } from "./star_anchors.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const enrichedPath = path.join(__dirname, "data", "players_enriched.json");
const outMd = path.join(__dirname, "data", "TOP50_STARS_AUDIT.md");

const TOP_50 = STAR_ANCHORS;

function fold(s) {
  return foldStarName(s);
}

function main() {
  const players = JSON.parse(fs.readFileSync(enrichedPath, "utf8"));
  const byFold = new Map();
  for (const p of players) {
    byFold.set(fold(p.playerName), p);
  }

  const rows = [];
  let found = 0;
  for (const e of TOP_50) {
    const f = fold(e.name);
    const p = byFold.get(f);
    if (p) found += 1;
    rows.push({
      ...e,
      inDb: !!p,
      matchedAs: p ? p.playerName : "—",
      squadCountry: p ? p.country : "—",
      hasHeight: p && typeof p.wikiHeight === "number",
    });
  }

  const missing = rows.filter((r) => !r.inDb);
  const modeledNations = new Set([
    "Argentina",
    "Belgium",
    "Brazil",
    "Croatia",
    "England",
    "France",
    "Germany",
    "Japan",
    "Mexico",
    "Morocco",
    "Netherlands",
    "Norway",
    "Portugal",
    "Spain",
    "Switzerland",
    "Uruguay",
    "USA",
  ]);
  function modeledCountryFromNote(note) {
    if (/outside 17 NT model/i.test(note)) return null;
    if (/outside 16 NT model/i.test(note)) return null;
    return note.replace(/\s*\/.*$/, "").replace(/\s*\(.*$/, "").trim();
  }
  const missingInModeled = missing.filter((r) => {
    const c = modeledCountryFromNote(r.note);
    return c && modeledNations.has(c);
  });

  const md = [];
  md.push("# Top 50 stars vs `players_enriched.json`");
  md.push("");
  md.push(`Generated: ${new Date().toISOString().slice(0, 10)}`);
  md.push("");
  md.push(
    "Scope: **only** players appearing in Wikipedia current squads for the **17 nations** modeled in `build_report.mjs` (`NT_PAGES`). Stars from other countries are **absent by design**, not a scrape bug."
  );
  md.push("");
  md.push(`- In list & in DB: **${found} / 50**`);
  md.push(`- Missing from DB: **${missing.length}** (many are non-modeled nations)`);
  md.push(
    `- Missing while note suggests a modeled nation (check spelling / call-up): **${missingInModeled.length}**`
  );
  md.push("");
  md.push("| # | Name | Note | In DB | Matched row | Squad NT | Height in row |");
  md.push("|---:|---|---|---|:---:|---|:---:|");
  for (const r of rows) {
    md.push(
      `| ${r.rank} | ${r.name} | ${r.note} | ${r.inDb ? "yes" : "no"} | ${r.matchedAs} | ${r.squadCountry} | ${r.hasHeight ? "yes" : r.inDb ? "no" : "—"} |`
    );
  }
  md.push("");
  md.push("### Missing names (no row after accent-fold match)");
  md.push("");
  for (const r of missing) {
    md.push(`- ${r.rank}. **${r.name}** — ${r.note}`);
  }
  md.push("");
  md.push("### Notes");
  md.push("");
  md.push(
    "- **Manuel Neuer:** Often absent from the current English Wikipedia Germany “Current squad” snapshot used by the build (retirement / not listed). Treat as **Wikipedia roster scope**, not a name-matching bug."
  );
  md.push(
    "- **Ousmane Dembélé:** Wikipedia uses accented spelling; accent-fold match aligns with `players_enriched.json`."
  );
  md.push("");

  fs.writeFileSync(outMd, md.join("\n"), "utf8");
  console.log(`Wrote ${outMd}`);
  console.log(`In DB: ${found}/50; missing: ${missing.length}`);
  if (missingInModeled.length) {
    console.log("Possible data gaps (modeled nation in note, still missing):");
    for (const r of missingInModeled) console.log(" -", r.name, r.note);
  }
}

main();
