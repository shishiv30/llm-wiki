#!/usr/bin/env node
/**
 * Fetches Wikipedia wikitext for UCL knockout rounds + finals and UEFA pedigree tables,
 * writes optional snapshot JSON consumed by ucl_recent.mjs / uefa_competitions.mjs.
 *
 * Usage (from repo root):
 *   node docs/reports/world-cup-2026-analysis/scripts/fetch_competition_snapshots.mjs
 *
 * Requires network. Polite delays between requests. On hard failure exits 1 without
 * overwriting good snapshots (unless --force-empty).
 */
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

import { UCL_RECENT_SOURCES } from "../ucl_recent.mjs";
import { UEFA_COMP_SOURCES, STATIC_CWC_PEDIGREE } from "../uefa_competitions.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPORT_DIR = path.resolve(__dirname, "..");
const DATA_DIR = path.join(REPORT_DIR, "data");
const OUT_UCL = path.join(DATA_DIR, "ucl_recent_snapshot.json");
const OUT_UEFA = path.join(DATA_DIR, "uefa_competitions_snapshot.json");

const MODELED_UCL_NATIONS = [
  "England",
  "Spain",
  "Germany",
  "France",
  "Italy",
  "Portugal",
  "Belgium",
  "Netherlands",
  "Norway",
  "Croatia",
  "Argentina",
  "Brazil",
];

/** FIFA / UEFA style codes in Sports series templates → report nation keys */
const CODE_TO_NATION = {
  ENG: "England",
  SCO: "Scotland",
  WAL: "Wales",
  NIR: "Northern Ireland",
  ESP: "Spain",
  GER: "Germany",
  FRA: "France",
  ITA: "Italy",
  POR: "Portugal",
  NED: "Netherlands",
  BEL: "Belgium",
  NOR: "Norway",
  CRO: "Croatia",
  SUI: "Switzerland",
  AUT: "Austria",
  TUR: "Turkey",
  UKR: "Ukraine",
  POL: "Poland",
  CZE: "Czech Republic",
  GRE: "Greece",
  RUS: "Russia",
  DEN: "Denmark",
  SWE: "Sweden",
  SRB: "Serbia",
  BIH: "Bosnia and Herzegovina",
  IRL: "Ireland",
  FIN: "Finland",
  HUN: "Hungary",
  ROU: "Romania",
  YUG: "Yugoslavia",
  BUL: "Bulgaria",
  ISR: "Israel",
  KAZ: "Kazakhstan",
  AZE: "Azerbaijan",
  CYP: "Cyprus",
};

const KNOCKOUT_PAGE = {
  season202526: "2025–26 UEFA Champions League knockout phase",
  season202425: "2024–25 UEFA Champions League knockout phase",
};

const FINAL_PAGE = {
  season202526: "2026 UEFA Champions League final",
  season202425: "2025 UEFA Champions League final",
};

const WIKI_API = "https://en.wikipedia.org/w/api.php";

function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

async function fetchText(url, retries = 4) {
  for (let i = 0; i < retries; i++) {
    const r = await fetch(url, {
      headers: {
        "User-Agent":
          "llm-wiki-report/1.0 (https://github.com/conjeezou/llm-wiki; Wikipedia API; polite crawl)",
        "Api-User-Agent": "llm-wiki-report/1.0",
      },
    });
    if (r.status === 429 && i < retries - 1) {
      await sleep(5000 * (i + 1));
      continue;
    }
    if (!r.ok) throw new Error(`${url} -> ${r.status}`);
    return r.text();
  }
  throw new Error(`${url} -> exhausted retries`);
}

async function fetchWikitext(pageTitle) {
  const u = new URL(WIKI_API);
  u.searchParams.set("action", "query");
  u.searchParams.set("prop", "revisions");
  u.searchParams.set("rvprop", "content");
  u.searchParams.set("rvslots", "main");
  u.searchParams.set("format", "json");
  u.searchParams.set("titles", pageTitle);
  const txt = await fetchText(u.toString());
  const j = JSON.parse(txt);
  const pages = j.query?.pages;
  if (!pages) throw new Error("no pages in response");
  const id = Object.keys(pages)[0];
  const page = pages[id];
  if (page.missing) throw new Error(`missing page: ${pageTitle}`);
  return page.revisions[0].slots.main["*"];
}

function extractSportsSeriesBody(wikitext, roundHeading) {
  const hIdx = wikitext.indexOf(roundHeading);
  if (hIdx === -1) return null;
  const after = wikitext.slice(hIdx + roundHeading.length);
  const sumIdx = after.indexOf("===Summary===");
  const chunk = sumIdx === -1 ? after : after.slice(sumIdx);
  const m = chunk.match(/\{\{#invoke:Sports series\|main\|generate_links=y([\s\S]*?)\}\}/);
  return m ? m[1] : null;
}

function tallyFifaCodesFromSeriesBody(body) {
  if (!body) return {};
  const t = {};
  const re = /\[\[[^\]]+\]\]\|([A-Z]{3})\|/g;
  let m;
  while ((m = re.exec(body))) {
    const c = m[1];
    t[c] = (t[c] || 0) + 1;
  }
  return t;
}

/** `[[Paris Saint-Germain FC|Paris Saint-Germain]]|FRA|` → first-segment wiki titles */
function extractClubTitlesFromSeriesBody(body) {
  const titles = new Set();
  if (!body) return titles;
  const re = /\[\[([^\]|#]+)(?:\|[^\]]+)?\]\]\|[A-Z]{3}\|/g;
  let m;
  while ((m = re.exec(body))) {
    const raw = m[1].trim().replace(/_/g, " ");
    if (raw) titles.add(raw);
  }
  return titles;
}

/** Union of clubs appearing in R16 / QF / SF Sports series blocks (knockout phase). */
function collectKnockoutClubTitles(koWt) {
  const heads = ["==Round of 16==", "==Quarter-finals==", "==Semi-finals=="];
  const all = new Set();
  for (const h of heads) {
    const b = extractSportsSeriesBody(koWt, h);
    if (!b) continue;
    for (const t of extractClubTitlesFromSeriesBody(b)) all.add(t);
  }
  return [...all].sort((a, b) => a.localeCompare(b));
}

function tallyToModeledNations(tally, modeled) {
  const out = {};
  for (const n of modeled) out[n] = 0;
  for (const [code, count] of Object.entries(tally)) {
    const nat = CODE_TO_NATION[code];
    if (nat && out[nat] !== undefined) out[nat] += count;
  }
  return out;
}

function firstNumber(str) {
  const m = String(str).match(/(\d+)/);
  return m ? parseInt(m[1], 10) : null;
}

/** Pick winner FIFA code from infobox scores when possible */
function winnerCodeFromScores(s1, s2, code1, code2) {
  const n1 = firstNumber(s1);
  const n2 = firstNumber(s2);
  if (n1 == null || n2 == null) return null;
  if (n1 > n2) return code1;
  if (n2 > n1) return code2;
  return null;
}

function parseFinalInfobox(wt, modeled) {
  const t1m = wt.match(/\|\s*team1association\s*=\s*\{\{fbaicon\|([A-Z]{3})/i);
  const t2m = wt.match(/\|\s*team2association\s*=\s*\{\{fbaicon\|([A-Z]{3})/i);
  const rows = {};
  for (const n of modeled) {
    rows[n] = { finalists: 0, champion: 0 };
  }
  if (!t1m || !t2m) return rows;
  const c1 = t1m[1];
  const c2 = t2m[1];
  const s1 = (wt.match(/\|\s*team1score\s*=\s*([^\n|]*)/) || ["", ""])[1].trim();
  const s2 = (wt.match(/\|\s*team2score\s*=\s*([^\n|]*)/) || ["", ""])[1].trim();
  const n1 = CODE_TO_NATION[c1];
  const n2 = CODE_TO_NATION[c2];
  if (n1 && rows[n1]) rows[n1].finalists = 1;
  if (n2 && rows[n2]) rows[n2].finalists = 1;
  const win = winnerCodeFromScores(s1, s2, c1, c2);
  const winNat = win ? CODE_TO_NATION[win] : null;
  if (winNat && rows[winNat]) rows[winNat].champion = 1;
  return rows;
}

function buildUclSeasonFromWiki(knockoutWt, finalWt, modeled) {
  const r16b = extractSportsSeriesBody(knockoutWt, "==Round of 16==");
  const qfb = extractSportsSeriesBody(knockoutWt, "==Quarter-finals==");
  const sfb = extractSportsSeriesBody(knockoutWt, "==Semi-finals==");
  if (!r16b || !qfb || !sfb) {
    throw new Error("UCL knockout: missing Sports series block for R16/QF/SF");
  }
  const r16 = tallyToModeledNations(tallyFifaCodesFromSeriesBody(r16b), modeled);
  const qf = tallyToModeledNations(tallyFifaCodesFromSeriesBody(qfb), modeled);
  const sf = tallyToModeledNations(tallyFifaCodesFromSeriesBody(sfb), modeled);
  const fin = parseFinalInfobox(finalWt, modeled);
  const out = {};
  for (const n of modeled) {
    out[n] = {
      r16: r16[n],
      qf: qf[n],
      sf: sf[n],
      finalists: fin[n].finalists,
      champion: fin[n].champion,
    };
  }
  return out;
}

/**
 * UCL: `List of European Cup and UEFA Champions League finals` — "Performances in finals by nation".
 * Rows: {{fba|ESP}} then | titles | runners-up
 */
function parseUclFinalsByNationTable(wt) {
  const cap = "|+ Performances in finals by nation";
  const idx = wt.indexOf(cap);
  if (idx === -1) return null;
  const slice = wt.slice(idx, idx + 20000);
  const out = {};
  const re =
    /\{\{fba\|([A-Z]{3})(?:\|[^}]*)?\}\}(?:\{\{[^}]+\}\})*\s*\n\| (\d+)\s*\n\| (\d+)/g;
  let m;
  while ((m = re.exec(slice))) {
    const code = m[1];
    const nat = CODE_TO_NATION[code];
    if (!nat) continue;
    out[nat] = {
      titles: parseInt(m[2], 10),
      runnersUp: parseInt(m[3], 10),
    };
  }
  return Object.keys(out).length ? out : null;
}

/**
 * UEL: table on main UEFA Europa League article — "Performance in finals by nation".
 */
function parseUelFinalsByNationTable(wt) {
  const cap = "|+ Performance in finals by nation";
  const idx = wt.indexOf(cap);
  if (idx === -1) return null;
  const slice = wt.slice(idx, idx + 25000);
  const out = {};
  const re =
    /\{\{fba\|([A-Z]{3})(?:\|[^}]*)?\}\}(?:\{\{[^}]+\}\})*\s*\n\|align=center\| (\d+)\s*\n\|align=center\| (\d+)/g;
  let m;
  while ((m = re.exec(slice))) {
    const code = m[1];
    const nat = CODE_TO_NATION[code];
    if (!nat) continue;
    out[nat] = {
      titles: parseInt(m[2], 10),
      runnersUp: parseInt(m[3], 10),
    };
  }
  return Object.keys(out).length ? out : null;
}

function ensurePedigreeKeys(partial, fullKeys) {
  const out = {};
  for (const k of fullKeys) {
    out[k] = partial[k] || { titles: 0, runnersUp: 0 };
  }
  return out;
}

const STATIC_UCL_KEYS = [
  "Spain",
  "England",
  "Italy",
  "Germany",
  "Netherlands",
  "Portugal",
  "France",
  "Belgium",
];
const STATIC_UEL_KEYS = [...STATIC_UCL_KEYS, "Switzerland"];
const STATIC_CWC_KEYS = [
  "England",
  "Spain",
  "Italy",
  "Germany",
  "Belgium",
  "France",
  "Netherlands",
  "Portugal",
];

async function main() {
  const delayMs = 1300;
  const notes = [];

  await sleep(delayMs);
  const ko2526 = await fetchWikitext(KNOCKOUT_PAGE.season202526);
  notes.push(`Fetched knockout ${KNOCKOUT_PAGE.season202526}`);
  await sleep(delayMs);
  const fin2526 = await fetchWikitext(FINAL_PAGE.season202526);
  notes.push(`Fetched final ${FINAL_PAGE.season202526}`);
  await sleep(delayMs);
  const ko2425 = await fetchWikitext(KNOCKOUT_PAGE.season202425);
  notes.push(`Fetched knockout ${KNOCKOUT_PAGE.season202425}`);
  await sleep(delayMs);
  const fin2425 = await fetchWikitext(FINAL_PAGE.season202425);
  notes.push(`Fetched final ${FINAL_PAGE.season202425}`);

  const season202526 = buildUclSeasonFromWiki(ko2526, fin2526, MODELED_UCL_NATIONS);
  const season202425 = buildUclSeasonFromWiki(ko2425, fin2425, MODELED_UCL_NATIONS);

  const uclPayload = {
    generatedAt: new Date().toISOString(),
    sources: { ...UCL_RECENT_SOURCES, knockoutPhase2526: KNOCKOUT_PAGE.season202526, knockoutPhase2425: KNOCKOUT_PAGE.season202425, final2526: FINAL_PAGE.season202526, final2425: FINAL_PAGE.season202425 },
    parseNotes: notes.join("; "),
    season202526,
    season202425,
    knockoutClubs202526: collectKnockoutClubTitles(ko2526),
    knockoutClubs202425: collectKnockoutClubTitles(ko2425),
  };

  fs.mkdirSync(DATA_DIR, { recursive: true });
  fs.writeFileSync(OUT_UCL, JSON.stringify(uclPayload, null, 2));
  console.log("Wrote", OUT_UCL);

  await sleep(delayMs);
  const wtUclFinals = await fetchWikitext(
    "List of European Cup and UEFA Champions League finals"
  );
  notes.push("Fetched List of European Cup and UEFA Champions League finals");
  await sleep(delayMs);
  const wtUel = await fetchWikitext("UEFA Europa League");
  notes.push("Fetched UEFA Europa League");

  const uclParsed = parseUclFinalsByNationTable(wtUclFinals);
  const uelParsed = parseUelFinalsByNationTable(wtUel);

  if (!uclParsed || Object.keys(uclParsed).length < 4) {
    console.error("UEFA UCL pedigree parse failed; check Wikipedia table format.");
    process.exitCode = 1;
    return;
  }
  if (!uelParsed || Object.keys(uelParsed).length < 4) {
    console.error("UEFA UEL pedigree parse failed; check Wikipedia table format.");
    process.exitCode = 1;
    return;
  }

  const uefaPayload = {
    generatedAt: new Date().toISOString(),
    sources: {
      ...UEFA_COMP_SOURCES,
      championsLeagueFinalsList:
        "https://en.wikipedia.org/wiki/List_of_European_Cup_and_UEFA_Champions_League_finals",
    },
    parseNotes:
      "UCL/UEL titles and runners-up from English Wikipedia 'Performance(s) in finals by nation' tables; CWC from repo static (no single aggregate table on wiki). Fetch log: " +
      notes.join("; ") +
      ".",
    ucl: ensurePedigreeKeys(uclParsed, STATIC_UCL_KEYS),
    uel: ensurePedigreeKeys(uelParsed, STATIC_UEL_KEYS),
    cwc: ensurePedigreeKeys({ ...STATIC_CWC_PEDIGREE }, STATIC_CWC_KEYS),
  };

  fs.writeFileSync(OUT_UEFA, JSON.stringify(uefaPayload, null, 2));
  console.log("Wrote", OUT_UEFA);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
