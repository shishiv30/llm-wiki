#!/usr/bin/env node
/**
 * Fetches Wikipedia NT squads + Wikipedia player club tables (2025–26 league apps/goals)
 * for all modeled players (no FPL / EPL Opta join). Writes JSON + index.html.
 * Run from repo root: node docs/reports/world-cup-2026-analysis/build_report.mjs
 * Output shape + i18n: see README.md in this directory.
 */
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { simulateBracket, GROUPS } from "./bracket_sim.mjs";
import {
  getForecastingAlgorithmStatic,
  buildComputedCoverageGaps,
  DATA_SCORE_WEIGHTS,
} from "./forecast_spec.mjs";
import { auditSquadRowsInPlace } from "./audit_players.mjs";
import { enrichPlayersWikiClub202526, parsePlayerExtras } from "./wiki_club_snippet.mjs";
import {
  buildRecentFormTable,
  RECENT_FORM_SOURCES,
  TOURNAMENT_WEIGHTS,
} from "./recent_form.mjs";
import {
  buildUefaCompetitionsTable,
  UEFA_COMP_SOURCES,
  getUefaCompetitionsSnapshotMeta,
} from "./uefa_competitions.mjs";
import { resolveClubZh } from "./zh_clubs.mjs";
import { buildBracketNotesBilingual, MODEL_NOTES_ZH } from "./zh_locale.mjs";
import {
  getUclRecent,
  UCL_RECENT_SOURCES,
  getUclRecentSnapshotMeta,
  getUclKnockoutClubTitles2526,
  getUclKnockoutClubTitles2425,
} from "./ucl_recent.mjs";
import {
  countRosterPlayersInUclKnockoutClubs,
  buildUclKnockoutClubMatchSet,
  rosterPlayerInUclKnockoutSet,
} from "./ucl_roster_overlap.mjs";
import { starAnchorTableBonus, STAR_TABLE_BONUS_PER_RANK } from "./star_anchors.mjs";

const WEAK_SOURCES = new Set([
  "infobox_senior_stint",
  "stale_wikipedia_last_row",
  "most_recent_fallback",
]);
const WEAK_SOURCE_SCALE = 0.5;

/** When primary club row is split 2025–26 and a calendar 2026 league row exists, blend club counting stats. */
const CLUB_BLEND_SPLIT = 0.65;
const CLUB_BLEND_CAL2026 = 0.35;

/** Top 100 table only — does not enter squadFormTop26 / dataScore / blendedScore. */
const TOP_PLAYERS_VP_WEIGHT = 0.28;

/** Blended score: only recent national-team form and data (same 40:50 ratio as before removing narrative). */
const BLEND_W_RECENT_FORM = 4 / 9;
const BLEND_W_DATA = 5 / 9;

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const OUT_DIR = __dirname;
const DATA_DIR = path.join(OUT_DIR, "data");

const NT_PAGES = {
  Argentina: "Argentina_national_football_team",
  Belgium: "Belgium_national_football_team",
  Brazil: "Brazil_national_football_team",
  Croatia: "Croatia_national_football_team",
  England: "England_national_football_team",
  France: "France_national_football_team",
  Germany: "Germany_national_football_team",
  Japan: "Japan_national_football_team",
  Mexico: "Mexico_national_football_team",
  Morocco: "Morocco_national_football_team",
  Netherlands: "Netherlands_national_football_team",
  Norway: "Norway_national_football_team",
  Portugal: "Portugal_national_football_team",
  Spain: "Spain_national_football_team",
  Switzerland: "Switzerland_national_football_team",
  Uruguay: "Uruguay_national_football_team",
  USA: "United_States_men's_national_soccer_team",
};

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
      await new Promise((x) => setTimeout(x, 5000 * (i + 1)));
      continue;
    }
    if (!r.ok) throw new Error(`${url} -> ${r.status}`);
    return r.text();
  }
  throw new Error(`${url} -> exhausted retries`);
}

async function fetchWikiHtml(title) {
  const u = new URL("https://en.wikipedia.org/w/api.php");
  u.searchParams.set("action", "parse");
  u.searchParams.set("page", title);
  u.searchParams.set("format", "json");
  u.searchParams.set("prop", "text");
  u.searchParams.set("redirects", "1");
  const txt = await fetchText(u.toString());
  return JSON.parse(txt);
}

function stripTags(html) {
  return html
    .replace(/<[^>]+>/g, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&nbsp;/gi, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/** Parse `<th>` player cell — allows nested markup inside the wiki link. */
function extractPlayerLinkFromTh(thInner) {
  const m = thInner.match(/<a\s+href="\/wiki\/([^"]+)"[^>]*>([\s\S]*?)<\/a>/i);
  if (!m) return null;
  const wikiSlug = m[1];
  const playerName =
    stripTags(m[2]).trim() ||
    decodeURIComponent(wikiSlug.replace(/_/g, " ").replace(/\+/g, " "));
  return { wikiSlug, playerName };
}

/**
 * One national-team `nat-fs-player` row. Layouts:
 * - Current squad: `<td>#</td><td>Pos</td><th>Player</th><td>bday</td><td>caps</td><td>goals</td><td>club</td>`
 * - Recent call-ups: `<td>Pos</td><th>Player</th><td>bday</td><td>caps</td><td>goals</td><td>club</td>`
 */
function parseNatFsPlayerRow(rowInner) {
  const row = rowInner;
  const th = row.match(/<th[^>]*>([\s\S]*?)<\/th>/i);
  if (!th) return null;
  const link = extractPlayerLinkFromTh(th[1]);
  if (!link) return null;
  const beforeTh = row.split(/<th[^>]*>/i)[0] || "";
  const leadingTds = [...beforeTh.matchAll(/<td[^>]*>([\s\S]*?)<\/td>/gi)].map((x) =>
    stripTags(x[1])
  );
  const afterThParts = row.split("</th>");
  const after = afterThParts.length > 1 ? afterThParts.slice(1).join("</th>") : "";
  const tds = [...after.matchAll(/<td[^>]*>([\s\S]*?)<\/td>/gi)].map((x) => stripTags(x[1]));
  if (tds.length < 4) return null;
  const caps = parseInt(tds[1], 10) || 0;
  const intlGoals = parseInt(tds[2], 10) || 0;
  const club = tds[3] || "";
  let posRaw = "";
  if (leadingTds.length >= 2) posRaw = leadingTds[1];
  else if (leadingTds.length === 1) posRaw = leadingTds[0];
  const posMatch = posRaw.match(/\b(GK|DF|MF|FW|D\s*F|M\s*F|F\s*W)\b/i);
  let pos = posMatch ? posMatch[1].replace(/\s/g, "").toUpperCase() : "";
  if (pos === "DF") pos = "DEF";
  if (!pos && /goalkeeper/i.test(posRaw)) pos = "GK";
  if (!pos && /defender/i.test(posRaw)) pos = "DEF";
  if (!pos && /midfield/i.test(posRaw)) pos = "MID";
  if (!pos && /forward/i.test(posRaw)) pos = "FWD";
  const ageMatch = row.match(/\(age\s+(\d{1,2})\)/i);
  const age = ageMatch ? parseInt(ageMatch[1], 10) : null;
  return {
    wikiSlug: link.wikiSlug,
    playerName: link.playerName,
    pos: pos || posRaw.slice(0, 8).trim() || "—",
    caps,
    intlGoals,
    club,
    age,
  };
}

function parseNatFsRowsFromSlice(htmlSlice) {
  const rows = [];
  const trRe = /<tr\s+class="nat-fs-player">([\s\S]*?)<\/tr>/gi;
  let m;
  while ((m = trRe.exec(htmlSlice))) {
    const parsed = parseNatFsPlayerRow(m[1]);
    if (parsed) rows.push(parsed);
  }
  return rows;
}

/**
 * Wikipedia lists ~26 players under **Current squad** and often another batch under
 * **Recent call-ups**. Stars such as Cristiano Ronaldo may appear only in the latter.
 * We merge both (dedupe by wiki slug; **current squad wins** on conflict).
 */
function parseWikiSquad(html) {
  const idx = html.search(/id="Current_squad"|>Current squad</i);
  if (idx === -1) return [];

  let tail = html.slice(idx, idx + 900000);
  const recentIdx = tail.search(/<h[23][^>]*>\s*Recent call-ups/i);
  let currentSlice = tail;
  let recentSlice = "";
  if (recentIdx !== -1) {
    currentSlice = tail.slice(0, recentIdx);
    const afterRecentHeading = tail.slice(recentIdx, recentIdx + 400000);
    const tableRe =
      /<table[^>]*class="[^"]*wikitable[^"]*"[^>]*>[\s\S]*?<\/table>/gi;
    let tm;
    while ((tm = tableRe.exec(afterRecentHeading))) {
      const chunk = tm[0];
      if (chunk.includes("nat-fs-player")) {
        recentSlice = chunk;
        break;
      }
    }
    if (!recentSlice) recentSlice = afterRecentHeading.slice(0, 120000);
  }

  const currentRows = parseNatFsRowsFromSlice(currentSlice);
  const recentRows = recentSlice ? parseNatFsRowsFromSlice(recentSlice) : [];
  const bySlug = new Map();
  for (const r of currentRows) bySlug.set(r.wikiSlug, { ...r, squadSource: "current" });
  /** Recent-only additions: keep established internationals (avoids +60 youth rows per NT page). */
  const recentKeep = (r) => (r.caps ?? 0) >= 15 || (r.intlGoals ?? 0) >= 3;
  for (const r of recentRows) {
    if (bySlug.has(r.wikiSlug)) continue;
    if (!recentKeep(r)) continue;
    bySlug.set(r.wikiSlug, { ...r, squadSource: "recent_callup" });
  }
  return [...bySlug.values()];
}

/** Optional JSON: extra NT players missing from Wikipedia squad tables (see `manual_nt_supplements.json`). */
function loadManualNtSupplements() {
  const p = path.join(DATA_DIR, "manual_nt_supplements.json");
  try {
    const raw = fs.readFileSync(p, "utf8");
    return JSON.parse(raw);
  } catch {
    return {};
  }
}

function mergeManualSupplements(squadsByCountry, supplementsByCountry) {
  for (const [country, extraList] of Object.entries(supplementsByCountry || {})) {
    if (!Array.isArray(extraList) || !squadsByCountry[country]) continue;
    const existing = new Set(squadsByCountry[country].players.map((p) => p.wikiSlug));
    for (const row of extraList) {
      if (!row?.wikiSlug || existing.has(row.wikiSlug)) continue;
      squadsByCountry[country].players.push({
        wikiSlug: row.wikiSlug,
        playerName: row.playerName || row.wikiSlug.replace(/_/g, " "),
        pos: row.pos || "—",
        caps: Number(row.caps) || 0,
        intlGoals: Number(row.intlGoals) || 0,
        club: row.club || "",
        age: row.age != null ? Number(row.age) : null,
        squadSource: "manual_supplement",
      });
      existing.add(row.wikiSlug);
    }
    squadsByCountry[country].squadSize = squadsByCountry[country].players.length;
  }
}

function minMaxNorm(values) {
  const v = values.filter((x) => Number.isFinite(x));
  if (!v.length) return () => 0;
  const lo = Math.min(...v);
  const hi = Math.max(...v);
  if (hi <= lo) return () => 50;
  return (x) => ((x - lo) / (hi - lo)) * 100;
}

function parseBdayFromHtml(html) {
  if (!html) return null;
  const m = html.match(/class="bday">\s*(\d{4})-(\d{2})-(\d{2})\s*</i);
  if (!m) return null;
  const y = parseInt(m[1], 10);
  const mo = parseInt(m[2], 10);
  const d = parseInt(m[3], 10);
  if (!Number.isFinite(y) || !Number.isFinite(mo) || !Number.isFinite(d)) return null;
  return { y, mo, d };
}

function ageFromBday(bday, snapshotISO) {
  if (!bday || !snapshotISO) return null;
  const t = new Date(snapshotISO + "T00:00:00Z");
  if (Number.isNaN(t.getTime())) return null;
  let age = t.getUTCFullYear() - bday.y;
  const m = t.getUTCMonth() + 1;
  const d = t.getUTCDate();
  if (m < bday.mo || (m === bday.mo && d < bday.d)) age -= 1;
  return age >= 0 && age <= 60 ? age : null;
}

/** Chinese club + player strings for the report (clubs from zh_clubs.mjs; players from data/zh_players_manual.json) */
function buildZhLexicon(playersEnriched) {
  const playersPath = path.join(DATA_DIR, "zh_players_manual.json");
  let manualPlayers = {};
  try {
    manualPlayers = JSON.parse(fs.readFileSync(playersPath, "utf8"));
  } catch {
    manualPlayers = {};
  }
  const clubs = {};
  const players = {};
  for (const [k, v] of Object.entries(manualPlayers)) {
    if (typeof v === "string" && v.trim() !== k.trim()) players[k] = v;
  }
  for (const p of playersEnriched) {
    if (p.club) clubs[p.club] = resolveClubZh(p.club);
  }
  return { clubs, players };
}

async function main() {
  fs.mkdirSync(DATA_DIR, { recursive: true });

  const squads = {};
  const playersEnriched = [];
  const snapshot = new Date().toISOString().slice(0, 10);

  for (const [country, page] of Object.entries(NT_PAGES)) {
    const j = await fetchWikiHtml(page);
    const html = j.parse.text["*"];
    const rows = parseWikiSquad(html);
    squads[country] = {
      wikipediaPage: page,
      snapshot,
      squadSize: rows.length,
      players: rows,
      squad_unverified: rows.length === 0,
    };
    for (const pl of rows) {
      playersEnriched.push({
        country,
        ...pl,
        eplTeamId: null,
        fplMatched: false,
        clubStats: null,
      });
    }
    await new Promise((r) => setTimeout(r, 1200 + Math.floor(Math.random() * 900)));
  }

  const ntSupplements = loadManualNtSupplements();
  mergeManualSupplements(squads, ntSupplements);

  const enrichedSlugs = new Set(playersEnriched.map((p) => p.wikiSlug));
  for (const [country, extraList] of Object.entries(ntSupplements)) {
    if (!Array.isArray(extraList) || !squads[country]) continue;
    for (const row of extraList) {
      if (!row?.wikiSlug || enrichedSlugs.has(row.wikiSlug)) continue;
      const pl = {
        wikiSlug: row.wikiSlug,
        playerName: row.playerName || row.wikiSlug.replace(/_/g, " "),
        pos: row.pos || "—",
        caps: Number(row.caps) || 0,
        intlGoals: Number(row.intlGoals) || 0,
        club: row.club || "",
        age: row.age != null ? Number(row.age) : null,
        squadSource: "manual_supplement",
      };
      playersEnriched.push({
        country,
        ...pl,
        eplTeamId: null,
        fplMatched: false,
        clubStats: null,
      });
      enrichedSlugs.add(row.wikiSlug);
    }
  }

  const squadAudit = await auditSquadRowsInPlace(playersEnriched, {
    fetchWikiHtml,
    delayMs: 400,
  });
  const auditHasWork =
    squadAudit.patched.length + squadAudit.unresolved.length + squadAudit.fetchFailed.length > 0;
  fs.writeFileSync(
    path.join(DATA_DIR, "squad_row_audit.json"),
    JSON.stringify(
      {
        generated: new Date().toISOString(),
        fromBuild: true,
        totals: {
          players: playersEnriched.length,
          untouched: squadAudit.untouched.length,
          patched: squadAudit.patched.length,
          unresolved: squadAudit.unresolved.length,
          fetchFailed: squadAudit.fetchFailed.length,
        },
        untouched: auditHasWork ? squadAudit.untouched : { omitted: true, count: squadAudit.untouched.length },
        patched: squadAudit.patched,
        unresolved: squadAudit.unresolved,
        fetchFailed: squadAudit.fetchFailed,
      },
      null,
      2
    )
  );
  if (squadAudit.patched.length || squadAudit.unresolved.length || squadAudit.fetchFailed.length) {
    console.log(
      `[squad audit] patched=${squadAudit.patched.length} unresolved=${squadAudit.unresolved.length} fetchFailed=${squadAudit.fetchFailed.length}`
    );
  }

  /** Cap for Wikipedia parse calls in this build (age cache + club enrichment share this ceiling). */
  const fetchBudget = Number.isFinite(Number(process.env.WIKI_FETCH_BUDGET))
    ? Math.max(0, Number(process.env.WIKI_FETCH_BUDGET))
    : 450;

  // Per-player Wikipedia extras cache: age + bday + height + foot + honours.
  // Single fetch per slug fills both the age and the deep-data fields used by
  // the report's Top Players + R16 roster sections.
  const ageCachePath = path.join(DATA_DIR, "wiki_player_age_cache.json");
  let ageCache = {};
  try {
    ageCache = JSON.parse(fs.readFileSync(ageCachePath, "utf8"));
  } catch {
    ageCache = {};
  }
  const HONOURS_DEFAULT = { ucl: 0, euro: 0, wc: 0, copa: 0, afc: 0, total: 0 };
  function entryHasExtras(c) {
    return c && typeof c === "object" && "honours" in c;
  }
  const uniqueSlugs = [...new Set(playersEnriched.map((p) => p.wikiSlug).filter(Boolean))];
  let ageFetches = 0;
  let ageBudgetExhausted = false;
  for (const slug of uniqueSlugs) {
    const cached = ageCache[slug];
    const ageOk = cached && typeof cached.age === "number";
    const extrasOk = entryHasExtras(cached);
    if (ageOk && extrasOk) continue;
    if (ageFetches >= fetchBudget) {
      ageBudgetExhausted = true;
      continue;
    }
    try {
      ageFetches += 1;
      const title = decodeURIComponent(String(slug)).replace(/ /g, "_");
      const j = await fetchWikiHtml(title);
      const html = j?.parse?.text?.["*"] || "";
      const bday = parseBdayFromHtml(html);
      const extras = parsePlayerExtras(html);
      ageCache[slug] = {
        age: ageFromBday(bday, snapshot),
        bday: bday
          ? `${bday.y}-${String(bday.mo).padStart(2, "0")}-${String(bday.d).padStart(2, "0")}`
          : null,
        height: extras.height ?? null,
        foot: extras.foot ?? null,
        honours: extras.honours ?? { ...HONOURS_DEFAULT },
        updated: snapshot,
      };
      if (ageFetches % 20 === 0) {
        try {
          fs.writeFileSync(ageCachePath, JSON.stringify(ageCache, null, 2));
        } catch {}
      }
      await new Promise((r) => setTimeout(r, 260 + Math.floor(Math.random() * 180)));
    } catch {
      ageCache[slug] = {
        age: cached?.age ?? null,
        bday: cached?.bday ?? null,
        height: cached?.height ?? null,
        foot: cached?.foot ?? null,
        honours: cached?.honours ?? { ...HONOURS_DEFAULT },
        updated: snapshot,
      };
    }
  }
  fs.writeFileSync(ageCachePath, JSON.stringify(ageCache, null, 2));
  for (const p of playersEnriched) {
    const c = ageCache[p.wikiSlug] || {};
    if (typeof p.age !== "number") {
      p.age = typeof c.age === "number" ? c.age : null;
    }
    p.wikiHeight = typeof c.height === "number" ? c.height : null;
    p.wikiFoot = c.foot || null;
    p.wikiHonours = c.honours ? { ...c.honours } : { ...HONOURS_DEFAULT };
  }
  if (ageBudgetExhausted) {
    console.warn(
      `[budget] age cache: WIKI_FETCH_BUDGET=${fetchBudget} exhausted; some entries remain incomplete. Rerun with a higher budget to fill.`
    );
  }

  const wikiCachePath = path.join(DATA_DIR, "wiki_player_cache.json");
  const skipWikiClubCache =
    process.env.SKIP_WIKI_CLUB_CACHE === "1" || process.env.FRESH_WIKI_CLUB === "1";
  const refetchWeakWikiClub = process.env.REFETCH_WEAK_WIKI_CLUB === "1";
  if (skipWikiClubCache) {
    console.warn(
      "[wiki club] SKIP_WIKI_CLUB_CACHE or FRESH_WIKI_CLUB=1 — ignoring wiki_player_cache.json hits; refetching club tables for fresh 2025–26 / 2024–25 rows."
    );
  }
  if (refetchWeakWikiClub) {
    console.warn(
      "[wiki club] REFETCH_WEAK_WIKI_CLUB=1 — refetching pages for cache rows whose source is weak (infobox / stale row / most_recent fallback)."
    );
  }
  const { stats: wikiClubFetchStats } = await enrichPlayersWikiClub202526({
    playersEnriched,
    fetchWikiHtml,
    fetchText,
    cachePath: wikiCachePath,
    candidateFilter: () => true,
    maxFetches: fetchBudget,
    delayMs: 1000,
    retryErrors: true,
    skipCache: skipWikiClubCache,
    weakSources: WEAK_SOURCES,
    refetchWeak: refetchWeakWikiClub,
  });

  /** Optional manual club stats keyed by `wikiSlug` (see README). */
  const overridesPath = path.join(DATA_DIR, "player_club_overrides.json");
  let playerClubOverrides = {};
  try {
    if (fs.existsSync(overridesPath)) {
      playerClubOverrides = JSON.parse(fs.readFileSync(overridesPath, "utf8"));
    }
  } catch {
    console.warn("[player_club_overrides.json] parse failed — ignoring overrides.");
  }
  for (const p of playersEnriched) {
    const o = playerClubOverrides[p.wikiSlug];
    if (o && typeof o === "object" && (o.leagueApps != null || o.leagueGoals != null)) {
      p.wikiClub202526 = {
        leagueApps: Number(o.leagueApps) || 0,
        leagueGoals: Number(o.leagueGoals) || 0,
        season: o.season != null ? String(o.season) : "manual",
        leagueName: o.leagueName != null ? String(o.leagueName) : null,
        source: "manual_override",
        seasonAssists: o.seasonAssists != null ? Number(o.seasonAssists) : null,
        resolvedTitle: o.resolvedTitle || null,
        fromCache: false,
        blendCal2026: null,
      };
    }
  }

  for (const p of playersEnriched) {
    let layer = null;
    if (p.wikiClub202526) {
      const w = p.wikiClub202526;
      const weak = WEAK_SOURCES.has(w.source);
      const scale = weak ? WEAK_SOURCE_SCALE : 1.0;
      let apps = Number(w.leagueApps) || 0;
      let goals = Number(w.leagueGoals) || 0;
      let wikiAssists = typeof w.seasonAssists === "number" ? w.seasonAssists : null;
      let blendNote = null;
      let seasonLabel = w.season != null ? String(w.season) : null;
      const b = w.blendCal2026;
      if (w.source === "split_2025_26" && b && (b.leagueApps || 0) > 0) {
        apps = apps * CLUB_BLEND_SPLIT + (Number(b.leagueApps) || 0) * CLUB_BLEND_CAL2026;
        goals = goals * CLUB_BLEND_SPLIT + (Number(b.leagueGoals) || 0) * CLUB_BLEND_CAL2026;
        if (wikiAssists != null && b.seasonAssists != null) {
          wikiAssists =
            wikiAssists * CLUB_BLEND_SPLIT + Number(b.seasonAssists) * CLUB_BLEND_CAL2026;
        } else if (b.seasonAssists != null) {
          wikiAssists =
            wikiAssists != null
              ? wikiAssists * CLUB_BLEND_SPLIT + Number(b.seasonAssists) * CLUB_BLEND_CAL2026
              : Number(b.seasonAssists) * CLUB_BLEND_CAL2026;
        }
        blendNote = `0.65×2025-26 + 0.35×${b.season || "2026"}`;
        seasonLabel = `${w.season}+cal2026`;
      }
      layer = {
        apps: Math.round(apps * scale),
        goals: Math.round(goals * scale * 10) / 10,
        assists: wikiAssists != null ? Math.round(wikiAssists * scale * 10) / 10 : null,
        source: w.source,
        leagueName: w.leagueName || null,
        weak,
        blendNote,
        seasonLabel: blendNote ? seasonLabel : w.season != null ? String(w.season) : null,
      };
    }
    p.clubLayer = layer;
  }

  let wikiCacheForReasons = {};
  try {
    wikiCacheForReasons = JSON.parse(fs.readFileSync(wikiCachePath, "utf8"));
  } catch {
    wikiCacheForReasons = {};
  }

  const missingByCountry = {};
  const missingFlat = [];
  for (const country of Object.keys(NT_PAGES)) {
    missingByCountry[country] = { layered: 0, wikiSnippet: 0, stillMissing: 0, squadSize: 0 };
  }
  for (const p of playersEnriched) {
    const c = missingByCountry[p.country];
    if (!c) continue;
    c.squadSize += 1;
    if (p.wikiClub202526) c.wikiSnippet += 1;
    if (p.clubLayer) c.layered += 1;
    else {
      c.stillMissing += 1;
      const ce = wikiCacheForReasons[p.wikiSlug];
      missingFlat.push({
        country: p.country,
        playerName: p.playerName,
        wikiSlug: p.wikiSlug,
        pos: p.pos,
        club: p.club,
        caps: p.caps,
        intlGoals: p.intlGoals,
        reason: ce?.error || "no_club_layer_match",
      });
    }
  }

  const missingReport = {
    generated: new Date().toISOString(),
    totals: {
      players: playersEnriched.length,
      layered: Object.values(missingByCountry).reduce((s, v) => s + v.layered, 0),
      wikiSnippet: Object.values(missingByCountry).reduce((s, v) => s + v.wikiSnippet, 0),
      stillMissing: missingFlat.length,
    },
    byCountry: missingByCountry,
    stillMissing: missingFlat,
  };
  fs.writeFileSync(
    path.join(DATA_DIR, "missing_player_report.json"),
    JSON.stringify(missingReport, null, 2)
  );
  console.log("Missing-player report:");
  for (const c of Object.keys(missingByCountry).sort()) {
    const v = missingByCountry[c];
    console.log(
      `  ${c.padEnd(13)} squad=${v.squadSize}  layered=${v.layered}  wikiSnippet=${v.wikiSnippet}  missing=${v.stillMissing}`
    );
  }

  if (process.env.REQUIRE_CLUB_LAYER === "1" && missingReport.totals.stillMissing > 0) {
    const sample = missingFlat
      .slice(0, 25)
      .map((x) => x.wikiSlug)
      .join(", ");
    console.error(
      `[REQUIRE_CLUB_LAYER] ${missingReport.totals.stillMissing} player(s) lack clubLayer after wiki + overrides. Add rows to data/player_club_overrides.json or fix Wikipedia. Sample slugs: ${sample}`
    );
    process.exit(1);
  }

  const byCountry = {};
  for (const c of Object.keys(NT_PAGES)) byCountry[c] = [];

  for (const p of playersEnriched) {
    byCountry[p.country].push(p);
  }

  const countries = Object.keys(NT_PAGES);
  const recentForm = buildRecentFormTable(countries);
  const uefaCompetitions = buildUefaCompetitionsTable(countries);
  fs.writeFileSync(
    path.join(DATA_DIR, "recent_form.json"),
    JSON.stringify(
      {
        generatedAt: new Date().toISOString(),
        sources: RECENT_FORM_SOURCES,
        tournamentWeights: TOURNAMENT_WEIGHTS,
        byCountry: recentForm,
      },
      null,
      2
    )
  );
  fs.writeFileSync(
    path.join(DATA_DIR, "uefa_competitions.json"),
    JSON.stringify(
      {
        generatedAt: new Date().toISOString(),
        sources: UEFA_COMP_SOURCES,
        byCountry: uefaCompetitions,
      },
      null,
      2
    )
  );

  /** Floor IEEE float artifacts to 2 decimals before they reach the embedded JSON. */
  const r2 = (x) => (typeof x === "number" ? Math.round(x * 100) / 100 : x);

  function ageWeight(age) {
    if (age >= 24 && age <= 29) return 1.0;
    if ((age >= 20 && age <= 23) || (age >= 30 && age <= 32)) return 0.85;
    if (typeof age === "number") return 0.7;
    return 0.85;
  }
  function playerLatestFormScore(p) {
    return playerLatestFormScoreBreakdown(p).total;
  }
  function playerLatestFormScoreBreakdown(p) {
    const intlGoalsComponent = (p.intlGoals || 0) * 1.8;
    const capsComponent = (p.caps || 0) * 0.045;
    const intl = intlGoalsComponent + capsComponent;
    const aw = ageWeight(p.age);
    if (p.pos === "GK") {
      if (p.clubLayer) {
        const cl = p.clubLayer;
        const clubGk = (cl.apps || 0) * 0.15;
        return {
          formulaBranch: "gk_with_club_layer",
          intlGoalsComponent: r2(intlGoalsComponent),
          capsComponent: r2(capsComponent),
          clubAppsComponent: r2(clubGk),
          clubGoalsComponent: 0,
          clubAssistsComponent: 0,
          ageWeight: aw,
          total: r2((intl + clubGk) * aw),
        };
      }
      return {
        formulaBranch: "gk_international_only",
        intlGoalsComponent: r2(intlGoalsComponent),
        capsComponent: r2(capsComponent),
        clubAppsComponent: 0,
        clubGoalsComponent: 0,
        clubAssistsComponent: 0,
        ageWeight: aw,
        total: r2(intl * aw),
      };
    }
    if (!p.clubLayer) {
      return {
        formulaBranch: "outfield_international_only",
        intlGoalsComponent: r2(intlGoalsComponent),
        capsComponent: r2(capsComponent),
        clubAppsComponent: 0,
        clubGoalsComponent: 0,
        clubAssistsComponent: 0,
        ageWeight: aw,
        total: r2(intl * aw),
      };
    }
    const cl = p.clubLayer;
    const assists = typeof cl.assists === "number" ? cl.assists : 0;
    const clubGoalsComponent = (cl.goals || 0) * 0.8;
    const clubAssistsComponent = assists * 0.5;
    const clubAppsComponent = (cl.apps || 0) * 0.08;
    const club = clubGoalsComponent + clubAssistsComponent + clubAppsComponent;
    return {
      formulaBranch: "outfield_with_club_layer",
      intlGoalsComponent: r2(intlGoalsComponent),
      capsComponent: r2(capsComponent),
      clubGoalsComponent: r2(clubGoalsComponent),
      clubAssistsComponent: r2(clubAssistsComponent),
      clubAppsComponent: r2(clubAppsComponent),
      ageWeight: aw,
      total: r2((intl + club) * aw),
    };
  }

  const uclKoClubTitles2526 = getUclKnockoutClubTitles2526();
  const uclKoClubTitles2425 = getUclKnockoutClubTitles2425();

  const teamAgg = [];
  for (const country of Object.keys(NT_PAGES)) {
    const list = byCountry[country];
    const intlGoals = list.reduce((s, x) => s + x.intlGoals, 0);
    const intlCaps = list.reduce((s, x) => s + x.caps, 0);
    const matched = list.filter((x) => x.fplMatched);
    const cov = list.length ? matched.length / list.length : 0;
    const sum = (fn) => matched.reduce((s, x) => s + fn(x.clubStats), 0);
    const eplGoals = matched.length ? sum((cs) => cs.goals) : 0;
    const eplAssists = matched.length ? sum((cs) => cs.assists) : 0;
    const eplXG = matched.length ? sum((cs) => cs.xG) : 0;
    const eplXAG = matched.length ? sum((cs) => cs.xAG) : 0;
    const eplTackles = matched.length ? sum((cs) => cs.tackles) : 0;
    const outfieldMatched = matched.filter((x) => x.pos !== "GK");
    const eplDef = outfieldMatched.length
      ? outfieldMatched.reduce(
          (s, x) =>
            s + (x.clubStats.tackles + x.clubStats.clearances_blocks_interceptions),
          0
        )
      : 0;
    const gkMatched = matched.filter((x) => x.pos === "GK");
    const eplGkSaves = gkMatched.reduce((s, x) => s + (x.clubStats?.saves || 0), 0);
    const eplGkCleanSheets = gkMatched.reduce(
      (s, x) => s + (x.clubStats?.clean_sheets || 0),
      0
    );
    const wikiGkOnly = list.filter(
      (x) => x.pos === "GK" && (x.clubLayer || x.wikiClub202526)
    );
    const wikiGkApps = wikiGkOnly.reduce((s, x) => {
      const apps = x.clubLayer?.apps ?? x.wikiClub202526?.leagueApps ?? 0;
      return s + apps;
    }, 0);
    /** GK league apps from clubLayer when present (same 0.65/0.35 blend as playerLatestFormScore), else raw wiki primary row — scaled into gkComposite alongside EPL saves/CS (zero without Opta). */
    let gkWikiWeighted = 0;
    for (const x of list) {
      if (x.pos !== "GK") continue;
      const apps = x.clubLayer?.apps ?? x.wikiClub202526?.leagueApps ?? 0;
      gkWikiWeighted += apps * 0.42;
    }
    const gkComposite = eplGkSaves + 5 * eplGkCleanSheets + gkWikiWeighted;
    /** Outfield clubLayer apps (Wikipedia unified layer) scaled into defensive-work composite. */
    const wikiOutfieldAppsNonEpl = list
      .filter((x) => x.pos !== "GK" && x.clubLayer)
      .reduce((s, x) => s + (x.clubLayer.apps || 0), 0);
    const DEF_WORK_WIKI_APPS_SCALE = 2.75;
    const defWorkComposite = eplDef + DEF_WORK_WIKI_APPS_SCALE * wikiOutfieldAppsNonEpl;
    const eplThreat = matched.length ? sum((cs) => cs.threat) : 0;
    const eplMin = matched.length ? sum((cs) => cs.minutes) : 0;
    const wikiSlice = list.filter((x) => x.wikiClub202526);

    const layered = list.filter((x) => x.clubLayer);
    const clubLeagueGoals =
      Math.round(layered.reduce((s, x) => s + (x.clubLayer.goals || 0), 0) * 10) / 10;
    const clubLeagueApps = layered.reduce((s, x) => s + (x.clubLayer.apps || 0), 0);
    /** Legacy field names: totals match clubLayer (scoring pipeline), not raw wiki primary row only. */
    const wikiLeagueGoals = r2(clubLeagueGoals);
    const wikiLeagueApps = clubLeagueApps;
    const clubGoalsPerApp =
      clubLeagueApps > 0 ? Math.round((clubLeagueGoals / clubLeagueApps) * 1000) / 1000 : 0;
    const sourceCounts = layered.reduce((acc, x) => {
      const k = x.clubLayer.source || "unknown";
      acc[k] = (acc[k] || 0) + 1;
      return acc;
    }, {});
    const weakSourceCount = layered.filter((x) => x.clubLayer.weak).length;
    const weakRatio = list.length ? Math.round((weakSourceCount / list.length) * 1000) / 1000 : 0;

    const formScores = list.map((p) => playerLatestFormScore(p)).sort((a, b) => b - a);
    const topN = Math.min(26, formScores.length);
    const squadFormTop26Mean =
      topN > 0 ? Math.round((formScores.slice(0, topN).reduce((s, x) => s + x, 0) / topN) * 100) / 100 : 0;

    const scoredForElite = list
      .map((p) => ({ p, score: playerLatestFormScore(p) }))
      .sort((a, b) => b.score - a.score);
    const top11 = scoredForElite.slice(0, Math.min(11, scoredForElite.length));
    const eliteTop11Mean =
      top11.length > 0
        ? Math.round((top11.reduce((s, x) => s + x.score, 0) / top11.length) * 100) / 100
        : 0;
    const eliteTop11ClubGoals = r2(
      top11.reduce((s, x) => s + (x.p.clubLayer?.goals != null ? Number(x.p.clubLayer.goals) : 0), 0)
    );
    const eliteTop11IntlGoals = top11.reduce((s, x) => s + (x.p.intlGoals || 0), 0);

    const rf = recentForm[country] || {
      score: 0,
      finishes: {},
      terms: [],
      weightSum: 0,
      numeratorSum: 0,
    };
    const uclRecent = getUclRecent(country);
    const uclKnockoutRoster2526 = countRosterPlayersInUclKnockoutClubs(list, uclKoClubTitles2526);
    const uclKnockoutRoster2425 = countRosterPlayersInUclKnockoutClubs(list, uclKoClubTitles2425);
    const uc = uefaCompetitions[country] || {
      ucl: { titles: 0, runnersUp: 0 },
      uel: { titles: 0, runnersUp: 0 },
      cwc: { titles: 0, runnersUp: 0 },
      weightedPoints: 0,
    };

    teamAgg.push({
      country,
      intlGoals,
      intlCaps,
      eplPlayersMatched: matched.length,
      squadSize: list.length,
      coverageEpl: Math.round(cov * 1000) / 1000,
      eplGoals: r2(eplGoals),
      eplAssists: r2(eplAssists),
      eplXG: r2(eplXG),
      eplXAG: r2(eplXAG),
      eplTackles: r2(eplTackles),
      eplDefActions: r2(eplDef),
      wikiOutfieldAppsNonEpl,
      defWorkComposite: r2(defWorkComposite),
      eplGkSaves: r2(eplGkSaves),
      eplGkCleanSheets: r2(eplGkCleanSheets),
      gkComposite: r2(gkComposite),
      gkWikiWeighted: r2(gkWikiWeighted),
      wikiGkAppsFallback: wikiGkApps,
      eplThreat: r2(eplThreat),
      eplMinutes: eplMin,
      wikiPlayersSnippets: wikiSlice.length,
      wikiLeagueGoals,
      wikiLeagueApps,
      clubLeagueGoals: r2(clubLeagueGoals),
      clubLeagueApps,
      clubGoalsPerApp,
      clubSourceCounts: sourceCounts,
      weakSourceCount,
      weakRatio,
      squadFormTop26Mean,
      eliteTop11Mean,
      eliteTop11ClubGoals,
      eliteTop11IntlGoals,
      recentFormScore: r2(rf.score),
      recentFormFinishes: rf.finishes,
      recentFormBreakdown: {
        score: r2(rf.score),
        weightSum: rf.weightSum ?? 0,
        numeratorSum: r2(rf.numeratorSum ?? 0),
        terms: (rf.terms || []).map((x) => ({
          tournament: x.tournament,
          stage: x.stage,
          basePoints: x.basePoints,
          medalBonus: x.medalBonus,
          points: x.points,
          weight: x.weight,
          weightedProduct: r2(x.weightedProduct),
        })),
      },
      uclRecent,
      ucl2526Points: r2(uclRecent.season202526.weightedPoints),
      ucl2425Points: r2(uclRecent.season202425.weightedPoints),
      uclKnockoutRoster2526,
      uclKnockoutRoster2425,
      uefaComp: uc,
    });
  }

  const nIntlG = minMaxNorm(teamAgg.map((t) => t.intlGoals));
  const nIntlPerSlot = minMaxNorm(teamAgg.map((t) => t.intlCaps / Math.max(1, t.squadSize)));
  const nSquadForm = minMaxNorm(teamAgg.map((t) => t.squadFormTop26Mean || 0));
  const nEliteTop11 = minMaxNorm(teamAgg.map((t) => t.eliteTop11Mean || 0));
  const nUcl2526 = minMaxNorm(teamAgg.map((t) => t.ucl2526Points || 0));
  const nUcl2425 = minMaxNorm(teamAgg.map((t) => t.ucl2425Points || 0));
  const nClubGoals = minMaxNorm(teamAgg.map((t) => t.clubLeagueGoals || 0));
  const nClubAppsPerSlot = minMaxNorm(
    teamAgg.map((t) => (t.clubLeagueApps || 0) / Math.max(1, t.squadSize))
  );
  const nClubGpa = minMaxNorm(teamAgg.map((t) => t.clubGoalsPerApp || 0));
  const nDefWork = minMaxNorm(teamAgg.map((t) => t.defWorkComposite || 0));
  const nGkComposite = minMaxNorm(teamAgg.map((t) => t.gkComposite || 0));

  const normFns = {
    ucl2526: nUcl2526,
    ucl2425: nUcl2425,
    squadFormTop26: nSquadForm,
    eliteTop11Form: nEliteTop11,
    intlGoals: nIntlG,
    intlCapsPerSlot: nIntlPerSlot,
    clubGoals: nClubGoals,
    clubAppsPerSlot: nClubAppsPerSlot,
    clubGoalsPerApp: nClubGpa,
    defWork: nDefWork,
    gkComposite: nGkComposite,
  };

  for (const t of teamAgg) {
    const slot = Math.max(1, t.squadSize);
    const list = byCountry[t.country] || [];
    const ageWeightedMean =
      list.length > 0
        ? list.reduce((s, p) => s + ageWeight(p.age), 0) / list.length
        : 0.85;

    function rawForDataKey(key) {
      switch (key) {
        case "ucl2526":
          return t.ucl2526Points || 0;
        case "ucl2425":
          return t.ucl2425Points || 0;
        case "squadFormTop26":
          return t.squadFormTop26Mean || 0;
        case "eliteTop11Form":
          return t.eliteTop11Mean || 0;
        case "intlGoals":
          return t.intlGoals;
        case "intlCapsPerSlot":
          return t.intlCaps / slot;
        case "ageCurve":
          return ageWeightedMean;
        case "clubGoals":
          return t.clubLeagueGoals || 0;
        case "clubAppsPerSlot":
          return (t.clubLeagueApps || 0) / slot;
        case "clubGoalsPerApp":
          return t.clubGoalsPerApp || 0;
        case "defWork":
          return t.defWorkComposite || 0;
        case "gkComposite":
          return t.gkComposite || 0;
        default:
          return 0;
      }
    }

    let sumParts = 0;
    t.dataScoreBreakdown = DATA_SCORE_WEIGHTS.map((spec) => {
      const raw = rawForDataKey(spec.key);
      const normalized0to100 =
        spec.key === "ageCurve" ? ageWeightedMean * 100 : normFns[spec.key](raw);
      const contribution = spec.weight * normalized0to100;
      sumParts += contribution;
      return {
        key: spec.key,
        weight: spec.weight,
        description: spec.description,
        rawMetric: spec.rawMetric,
        raw: spec.key === "ageCurve" ? Math.round(raw * 1000) / 1000 : r2(raw),
        normalized0to100: r2(normalized0to100),
        contribution: r2(contribution),
        scaledByMinMaxAcrossNations: spec.key !== "ageCurve",
      };
    });

    t.dataScore = Math.round(Math.max(0, sumParts) * 100) / 100;
    t.dataScoreBreakdownSumCheck = r2(
      t.dataScoreBreakdown.reduce((s, row) => s + row.contribution, 0)
    );

    t.blendBreakdown = {
      formula: "(4/9)×recentFormScore + (5/9)×dataScore",
      weights: {
        recentForm: BLEND_W_RECENT_FORM,
        data: BLEND_W_DATA,
      },
      recentFormScore: t.recentFormScore,
      dataScore: t.dataScore,
      products: {
        recentForm: r2(BLEND_W_RECENT_FORM * t.recentFormScore),
        data: r2(BLEND_W_DATA * t.dataScore),
      },
    };
    t.blendedScore =
      Math.round(
        (BLEND_W_RECENT_FORM * t.recentFormScore + BLEND_W_DATA * t.dataScore) * 100
      ) / 100;
    t.blendBreakdown.blendedScore = t.blendedScore;
  }

  teamAgg.sort((a, b) => b.blendedScore - a.blendedScore);
  function formatRecentFinishes(finishes) {
    const entries = Object.entries(finishes || {});
    return entries.length ? entries.map(([k, v]) => `${k}: ${v}`).join("; ") : "no modeled recent tournament finish";
  }
  function labelForDataKey(key, lang = "en") {
    const labels = {
      en: {
        ucl2526: "UCL 2025-26 federation points",
        ucl2425: "UCL 2024-25 federation points",
        squadFormTop26: "top-26 squad form",
        eliteTop11Form: "elite top-11 form",
        intlGoals: "international goals",
        intlCapsPerSlot: "caps per squad slot",
        ageCurve: "age curve",
        clubGoals: "club league goals",
        clubAppsPerSlot: "club apps per squad slot",
        clubGoalsPerApp: "club goals per app",
        defWork: "defensive workload",
        gkComposite: "goalkeeper workload",
      },
      zh: {
        ucl2526: "2025-26 欧冠足协分",
        ucl2425: "2024-25 欧冠足协分",
        squadFormTop26: "Top26 阵容形态",
        eliteTop11Form: "Top11 精英形态",
        intlGoals: "国家队进球",
        intlCapsPerSlot: "每席国家队出场",
        ageCurve: "年龄曲线",
        clubGoals: "俱乐部联赛进球",
        clubAppsPerSlot: "每席俱乐部出场",
        clubGoalsPerApp: "俱乐部每场进球",
        defWork: "防守工作量",
        gkComposite: "门将工作量",
      },
    };
    return labels[lang]?.[key] || key;
  }
  function rankMetric(rows, getter, { lowerIsBetter = false } = {}) {
    const values = rows
      .map((t) => ({ country: t.country, value: Number(getter(t)) || 0 }))
      .sort((a, b) => (lowerIsBetter ? a.value - b.value : b.value - a.value));
    return Object.fromEntries(
      values.map((x, i) => [
        x.country,
        { rank: i + 1, of: values.length, value: r2(x.value) },
      ])
    );
  }
  function strongCurrentSourceCount(t) {
    const counts = t.clubSourceCounts || {};
    return [
      "split_2025_26",
      "calendar_2026",
      "calendar_year",
      "calendar_year_league",
      "liga_mx_halves",
      "manual_override",
    ].reduce((s, k) => s + (counts[k] || 0), 0);
  }
  function buildRankContexts(rows) {
    return {
      squadFormTop26: rankMetric(rows, (t) => t.squadFormTop26Mean),
      eliteTop11Form: rankMetric(rows, (t) => t.eliteTop11Mean),
      weakRatio: rankMetric(rows, (t) => t.weakRatio, { lowerIsBetter: true }),
      clubLayerCoverage: rankMetric(
        rows,
        (t) => (t.squadSize ? (missingByCountry[t.country]?.layered || 0) / t.squadSize : 0)
      ),
      currentSeasonRows: rankMetric(rows, (t) => strongCurrentSourceCount(t) / Math.max(1, t.squadSize)),
      squadSize: rankMetric(rows, (t) => t.squadSize),
      uclKnockoutRoster2526: rankMetric(rows, (t) => t.uclKnockoutRoster2526 || 0),
      gkComposite: rankMetric(rows, (t) => t.gkComposite || 0),
    };
  }
  const scoreDefinitions = {
    blendFormula: {
      en: "blendedScore = (4/9 × recentFormScore) + (5/9 × dataScore). This keeps tournament results and current squad data on the same 0-100 scale before the final mix.",
      zh: "综合分 blendedScore = (4/9 × 近期战绩分 recentFormScore) + (5/9 × 数据分 dataScore)。也就是说，最终排名不是只看阵容数据，也不是只看大赛成绩；两条轴都先放到 0-100 附近的尺度，再按 4:5 混合。",
    },
    dataScoreFormula: {
      en: "dataScore = Σ(weight_i × normalizedInput_i). Most inputs are min-max normalized to 0-100 across the 17 modeled nations; ageCurve uses the squad's mean age weight directly.",
      zh: "数据分 dataScore = Σ(每个指标权重 × 该指标的归一化输入)。除年龄曲线外，大多数指标会在 17 支建模球队之间做 min-max 归一化到 0-100；所以表里的贡献值 = 权重 × 归一化后的输入，而不是原始数据直接相加。",
    },
    playerLatestFormScoreOutfield: {
      en: "Outfield playerLatestFormScore = (intlGoals × 1.8 + caps × 0.045 + clubGoals × 0.8 + clubAssists × 0.5 + clubApps × 0.08) × ageWeight.",
      zh: "非门将球员表现分 playerLatestFormScore = (国家队进球 × 1.8 + 国家队出场 × 0.045 + 俱乐部联赛进球 × 0.8 + 俱乐部联赛助攻 × 0.5 + 俱乐部联赛出场 × 0.08) × 年龄权重。它强调国家队产出，同时把当前俱乐部赛季的进球、助攻和出勤纳入计算。",
    },
    playerLatestFormScoreGk: {
      en: "Goalkeeper playerLatestFormScore = (intlGoals × 1.8 + caps × 0.045 + clubApps × 0.15) × ageWeight; without Opta saves/clean sheets, club appearances are the main current-season GK signal.",
      zh: "门将球员表现分 playerLatestFormScore = (国家队进球 × 1.8 + 国家队出场 × 0.045 + 俱乐部联赛出场 × 0.15) × 年龄权重。因为当前没有稳定的扑救/零封等 Opta 数据，门将的俱乐部出场是主要的当前赛季信号。",
    },
    ageWeight: {
      en: "ageWeight: 24-29 = 1.00; 20-23 or 30-32 = 0.85; other known ages = 0.70; missing age = 0.85.",
      zh: "年龄权重 ageWeight：24-29 岁按 1.00 计算；20-23 岁或 30-32 岁按 0.85；其他已知年龄按 0.70；缺失年龄按 0.85。这个权重用于避免极年轻或明显过老球员在表现分里被等同于黄金年龄段球员。",
    },
    dataWeights: DATA_SCORE_WEIGHTS.map((x) => ({ key: x.key, weight: x.weight })),
  };
  function buildTopPlayerContributors(country) {
    return playersEnriched
      .filter((p) => p.country === country)
      .map((p) => {
        const breakdown = playerLatestFormScoreBreakdown(p);
        return {
          playerName: p.playerName,
          pos: p.pos,
          age: p.age ?? null,
          club: p.club || null,
          score: breakdown.total,
          scoreBreakdown: breakdown,
          clubLayer: p.clubLayer
            ? {
                apps: p.clubLayer.apps ?? null,
                goals: p.clubLayer.goals ?? null,
                assists: p.clubLayer.assists ?? null,
                source: p.clubLayer.source || null,
                weak: Boolean(p.clubLayer.weak),
                seasonLabel: p.clubLayer.seasonLabel || p.wikiClub202526?.season || null,
              }
            : null,
        };
      })
      .sort((a, b) => b.score - a.score)
      .slice(0, 5);
  }
  function buildGoalkeeperDetails(t, rankContexts) {
    const keepers = playersEnriched
      .filter((p) => p.country === t.country && p.pos === "GK")
      .map((p) => {
        const breakdown = playerLatestFormScoreBreakdown(p);
        const layer = p.clubLayer || null;
        const sourceNote =
          layer && layer.apps != null
            ? {
                en: `Recent defensive signal uses ${layer.apps} club league apps from ${layer.source || "wiki club layer"}${layer.seasonLabel ? ` (${layer.seasonLabel})` : ""}; saves/clean sheets are not available in the current source layer.`,
                zh: `近期防守信号使用 ${layer.apps} 次俱乐部联赛出场，来源为 ${layer.source || "wiki club layer"}${layer.seasonLabel ? `（${layer.seasonLabel}）` : ""}；当前来源层没有稳定的扑救/零封数据。`,
              }
            : {
                en: "No usable current club layer is available for this goalkeeper; the score falls back to international goals/caps only, with no saves/clean-sheet feed.",
                zh: "该门将缺少可用的当前俱乐部层；得分回退为国家队进球/出场，且没有扑救/零封数据源。",
              };
        return {
          playerName: p.playerName,
          pos: p.pos,
          age: p.age ?? null,
          club: p.club || null,
          caps: p.caps || 0,
          intlGoals: p.intlGoals || 0,
          score: breakdown.total,
          scoreBreakdown: breakdown,
          clubLayer: layer
            ? {
                apps: layer.apps ?? null,
                goals: layer.goals ?? null,
                assists: layer.assists ?? null,
                source: layer.source || null,
                weak: Boolean(layer.weak),
                seasonLabel: layer.seasonLabel || p.wikiClub202526?.season || null,
              }
            : null,
          recentDefenseSignal: {
            clubApps: layer?.apps ?? null,
            clubSource: layer?.source || null,
            seasonLabel: layer?.seasonLabel || p.wikiClub202526?.season || null,
            saves: null,
            cleanSheets: null,
            sourceNote,
          },
        };
      })
      .sort((a, b) => b.score - a.score);
    const notes = [];
    if ((t.eplGkSaves || 0) === 0 && (t.eplGkCleanSheets || 0) === 0) {
      notes.push({
        severity: "warning",
        en: "Recent saves and clean sheets are not populated by the current data sources, so goalkeeper defense is proxied by current club league apps plus caps.",
        zh: "当前数据源没有填充近期扑救和零封，因此门将防守表现用当前俱乐部联赛出场加国家队出场作为替代信号。",
      });
    } else {
      notes.push({
        severity: "info",
        en: `Team GK Opta-style layer: ${t.eplGkSaves || 0} saves and ${t.eplGkCleanSheets || 0} clean sheets.`,
        zh: `球队门将 Opta 类层：${t.eplGkSaves || 0} 次扑救，${t.eplGkCleanSheets || 0} 次零封。`,
      });
    }
    notes.push({
      severity: "info",
      en: `Team gkComposite is ${r2(t.gkComposite || 0)} (rank ${rankContexts.gkComposite[t.country].rank}/${rankContexts.gkComposite[t.country].of}); wiki-weighted club apps contribute ${r2(t.gkWikiWeighted || 0)}.`,
      zh: `球队 gkComposite 为 ${r2(t.gkComposite || 0)}（排名 ${rankContexts.gkComposite[t.country].rank}/${rankContexts.gkComposite[t.country].of}）；Wikipedia 加权俱乐部出场贡献 ${r2(t.gkWikiWeighted || 0)}。`,
    });
    return {
      teamGkComposite: r2(t.gkComposite || 0),
      gkWikiWeighted: r2(t.gkWikiWeighted || 0),
      eplGkSaves: t.eplGkSaves || 0,
      eplGkCleanSheets: t.eplGkCleanSheets || 0,
      rankContext: {
        gkComposite: rankContexts.gkComposite[t.country],
      },
      notes,
      keepers,
    };
  }
  function buildDataQuality(t, rankContexts) {
    const missing = missingByCountry[t.country] || {
      layered: 0,
      wikiSnippet: 0,
      stillMissing: 0,
      squadSize: t.squadSize || 0,
    };
    const strongCurrentRows = strongCurrentSourceCount(t);
    const currentSeasonRatio = t.squadSize ? r2(strongCurrentRows / t.squadSize) : 0;
    const layeredRatio = t.squadSize ? r2((missing.layered || 0) / t.squadSize) : 0;
    const staleModeledSplitRows = playersEnriched.filter(
      (p) =>
        p.country === t.country &&
        p.wikiClub202526?.source === "split_2025_26" &&
        !Object.prototype.hasOwnProperty.call(p.wikiClub202526, "blendCal2026")
    ).length;
    const notes = [];
    if ((missing.stillMissing || 0) > 0) {
      notes.push({
        severity: "warning",
        en: `${missing.stillMissing}/${missing.squadSize} players are missing a usable club layer, which can dampen player-performance and league-production axes.`,
        zh: `${missing.squadSize} 人中有 ${missing.stillMissing} 人缺少可用俱乐部层，可能压低球员表现与联赛产出轴。`,
      });
    }
    if ((t.weakRatio || 0) > 0.25) {
      notes.push({
        severity: "warning",
        en: `Weak-source ratio is ${r2(t.weakRatio * 100)}%, so some club rows are stale/career fallbacks scaled by 0.5 before scoring.`,
        zh: `弱来源比例为 ${r2(t.weakRatio * 100)}%，部分俱乐部行是陈旧/生涯回退来源，入模前按 0.5 缩放。`,
      });
    }
    if (staleModeledSplitRows > 0) {
      notes.push({
        severity: "warning",
        en: `${staleModeledSplitRows} modeled split-season cache rows lack blendCal2026, so the 0.65/0.35 club blend may be incomplete.`,
        zh: `${staleModeledSplitRows} 条已建模分拆赛季缓存缺少 blendCal2026，0.65/0.35 俱乐部混合可能不完整。`,
      });
    }
    if (layeredRatio >= 0.98 && currentSeasonRatio >= 0.75) {
      notes.push({
        severity: "advantage",
        en: `Data coverage is rich: ${missing.layered}/${missing.squadSize} players have club layers and ${strongCurrentRows} rows are current-season style sources.`,
        zh: `数据覆盖较丰富：${missing.squadSize} 人中 ${missing.layered} 人有俱乐部层，${strongCurrentRows} 条是当前赛季类来源。`,
      });
    }
    if (rankContexts.squadSize[t.country]?.rank <= 3) {
      notes.push({
        severity: "info",
        en: `This roster has one of the largest modeled player pools (${t.squadSize}, rank ${rankContexts.squadSize[t.country].rank}/${rankContexts.squadSize[t.country].of}), so aggregate axes have more rows behind them.`,
        zh: `该队建模球员池偏大（${t.squadSize} 人，排名 ${rankContexts.squadSize[t.country].rank}/${rankContexts.squadSize[t.country].of}），聚合指标背后样本更多。`,
      });
    }
    if (rankContexts.uclKnockoutRoster2526[t.country]?.rank <= 3) {
      notes.push({
        severity: "advantage",
        en: `Roster-to-UCL knockout overlap is high (${t.uclKnockoutRoster2526}, rank ${rankContexts.uclKnockoutRoster2526[t.country].rank}/${rankContexts.uclKnockoutRoster2526[t.country].of}), supporting the club-depth interpretation.`,
        zh: `阵容与欧冠淘汰赛俱乐部重合度较高（${t.uclKnockoutRoster2526} 人，排名 ${rankContexts.uclKnockoutRoster2526[t.country].rank}/${rankContexts.uclKnockoutRoster2526[t.country].of}），支撑俱乐部厚度解读。`,
      });
    }
    if (!notes.length) {
      notes.push({
        severity: "info",
        en: "No major coverage penalty or data-rich advantage flag was detected for this team.",
        zh: "未检测到明显覆盖率惩罚或数据偏丰富优势标记。",
      });
    }
    return {
      squadSize: t.squadSize,
      clubLayered: missing.layered || 0,
      stillMissing: missing.stillMissing || 0,
      weakRatio: t.weakRatio || 0,
      strongCurrentRows,
      currentSeasonRatio,
      layeredRatio,
      staleModeledSplitRows,
      notes,
    };
  }
  function buildTop5Explanations(rows) {
    const rankContexts = buildRankContexts(rows);
    return rows.slice(0, 5).map((t, idx) => {
      const topDataContributions = [...(t.dataScoreBreakdown || [])]
        .sort((a, b) => b.contribution - a.contribution)
        .slice(0, 5)
        .map((x) => ({
          key: x.key,
          label: { en: labelForDataKey(x.key, "en"), zh: labelForDataKey(x.key, "zh") },
          contribution: x.contribution,
          normalized0to100: x.normalized0to100,
          raw: x.raw,
          weight: x.weight,
        }));
      const products = t.blendBreakdown?.products || {};
      const leadAxis =
        (products.recentForm || 0) >= (products.data || 0) ? "recentForm" : "data";
      const rankContext = {
        squadFormTop26: rankContexts.squadFormTop26[t.country],
        eliteTop11Form: rankContexts.eliteTop11Form[t.country],
        weakRatio: rankContexts.weakRatio[t.country],
        clubLayerCoverage: rankContexts.clubLayerCoverage[t.country],
        currentSeasonRows: rankContexts.currentSeasonRows[t.country],
        squadSize: rankContexts.squadSize[t.country],
        uclKnockoutRoster2526: rankContexts.uclKnockoutRoster2526[t.country],
        gkComposite: rankContexts.gkComposite[t.country],
      };
      const topPlayerContributors = buildTopPlayerContributors(t.country);
      const goalkeeperDetails = buildGoalkeeperDetails(t, rankContexts);
      const dataQuality = buildDataQuality(t, rankContexts);
      const topReasons = [
        {
          en: `Blend shape: recent form contributes ${r2(products.recentForm || 0)} and data contributes ${r2(products.data || 0)} to the blended score; ${leadAxis === "recentForm" ? "recent form" : "data"} is the larger side of the mix.`,
          zh: `综合结构：近期贡献 ${r2(products.recentForm || 0)}，数据贡献 ${r2(products.data || 0)}；${leadAxis === "recentForm" ? "近期状态" : "数据分"}是更大的半边。`,
        },
        {
          en: `Player-performance context: squadFormTop26 ranks ${rankContext.squadFormTop26.rank}/${rankContext.squadFormTop26.of}, and eliteTop11Form ranks ${rankContext.eliteTop11Form.rank}/${rankContext.eliteTop11Form.of} among modeled nations.`,
          zh: `球员表现背景：Top26 阵容形态排名 ${rankContext.squadFormTop26.rank}/${rankContext.squadFormTop26.of}，Top11 精英形态排名 ${rankContext.eliteTop11Form.rank}/${rankContext.eliteTop11Form.of}。`,
        },
        {
          en: `Goalkeeper context: gkComposite is ${goalkeeperDetails.teamGkComposite}, ranking ${rankContext.gkComposite.rank}/${rankContext.gkComposite.of}; current save/clean-sheet data is flagged separately below when unavailable.`,
          zh: `门将背景：gkComposite 为 ${goalkeeperDetails.teamGkComposite}，排名 ${rankContext.gkComposite.rank}/${rankContext.gkComposite.of}；若近期扑救/零封数据不可用，下方会单独标注。`,
        },
        ...topDataContributions.slice(0, 3).map((x) => ({
          en: `${x.label.en} adds ${x.contribution} data-score points: raw ${x.raw}, normalized input ${x.normalized0to100}, weight ${x.weight}.`,
          zh: `${x.label.zh}贡献 ${x.contribution} 个数据分：原始 ${x.raw}，归一化输入 ${x.normalized0to100}，权重 ${x.weight}。`,
        })),
        {
          en: `Top player contributors by playerLatestFormScore: ${topPlayerContributors
            .slice(0, 3)
            .map((p) => `${p.playerName} ${p.score}`)
            .join(", ")}.`,
          zh: `按 playerLatestFormScore 计算的前三球员贡献：${topPlayerContributors
            .slice(0, 3)
            .map((p) => `${p.playerName} ${p.score}`)
            .join("、")}。`,
        },
        {
          en: `Recent-form record: ${formatRecentFinishes(t.recentFormFinishes)}.`,
          zh: `近期战绩：${formatRecentFinishes(t.recentFormFinishes)}。`,
        },
      ];
      return {
        rank: idx + 1,
        country: t.country,
        blendedScore: t.blendedScore,
        recentFormScore: t.recentFormScore,
        dataScore: t.dataScore,
        blendProducts: {
          recentForm: r2(products.recentForm || 0),
          data: r2(products.data || 0),
        },
        topDataContributions,
        scoreDefinitions,
        rankContext,
        topPlayerContributors,
        goalkeeperDetails,
        dataQuality,
        recentFormFinishes: t.recentFormFinishes || {},
        reasons: topReasons,
      };
    });
  }

  const bracketRaw = simulateBracket(teamAgg);
  function slimBracket(b) {
    const placementsSlim = {};
    for (const L of Object.keys(b.placements)) {
      const p = b.placements[L];
      placementsSlim[L] = [p.first, p.second, p.third, p.fourth];
    }
    return {
      placements: placementsSlim,
      r32: b.r32.map(({ id, label, home, away, winner }) => ({
        id,
        label,
        home,
        away,
        winner,
      })),
      r16: b.r16.map(({ code, left, right, winner }) => ({ code, left, right, winner })),
      qf: b.qf.map(({ code, left, right, winner }) => ({ code, left, right, winner })),
      sf: b.sf.map(({ code, left, right, winner }) => ({ code, left, right, winner })),
      final: {
        code: b.final.code,
        left: b.final.left,
        right: b.final.right,
        winner: b.final.winner,
      },
      top3InQuarterFinals: b.top3InQuarterFinals,
      collisionNotes: b.collisionNotes,
    };
  }
  const bracket = slimBracket(bracketRaw);
  const top3Countries = teamAgg.slice(0, 3).map((t) => t.country);
  const top5Explanations = buildTop5Explanations(teamAgg);
  const bracketNotes = buildBracketNotesBilingual({
    collisionNotes: bracketRaw.collisionNotes,
    top3Countries,
    top3InQf: bracketRaw.top3InQuarterFinals,
  });

  fs.writeFileSync(path.join(DATA_DIR, "squads.json"), JSON.stringify(squads, null, 2));
  fs.writeFileSync(
    path.join(DATA_DIR, "players_enriched.json"),
    JSON.stringify(playersEnriched, null, 2)
  );
  fs.writeFileSync(path.join(DATA_DIR, "team_aggregate.json"), JSON.stringify(teamAgg, null, 2));
  fs.writeFileSync(path.join(DATA_DIR, "bracket.json"), JSON.stringify(bracket, null, 2));

  const uclKoMatchSet2526ForPlayers = buildUclKnockoutClubMatchSet(uclKoClubTitles2526);

  function valueProxy(p) {
    const honoursTotal = (p.wikiHonours && p.wikiHonours.total) || 0;
    const aw = ageWeight(p.age);
    if (p.pos === "GK") {
      const cl = p.clubLayer || { apps: 0 };
      const block = (cl.apps || 0) * 0.12 + honoursTotal * 1.5;
      return Math.round(block * aw * 100) / 100 + p.intlGoals * 0.4;
    }
    const cl = p.clubLayer || { goals: 0, apps: 0, assists: 0 };
    const assists = typeof cl.assists === "number" ? cl.assists : 0;
    const goalContrib = (cl.goals || 0) * 1.0 + assists * 0.7;
    const presence = (cl.apps || 0) * 0.06;
    const trophy = honoursTotal * 1.5;
    return Math.round((goalContrib + presence + trophy) * aw * 100) / 100 + p.intlGoals * 0.4;
  }

  function topPlayersTableScore(p) {
    const model = playerLatestFormScore(p);
    const vp = valueProxy(p);
    const anchor = starAnchorTableBonus(p.playerName);
    return r2(model + TOP_PLAYERS_VP_WEIGHT * vp + anchor);
  }

  /**
   * @param {object} p enriched player
   * @param {number | { score?: number } | undefined} scoreOrOpts legacy: model score number; or `{ score }` for table-only override
   */
  function snapshotPlayer(p, scoreOrOpts) {
    const modelScore = r2(playerLatestFormScore(p));
    let score = modelScore;
    if (typeof scoreOrOpts === "number") {
      score = r2(scoreOrOpts);
    } else if (
      scoreOrOpts &&
      typeof scoreOrOpts === "object" &&
      typeof scoreOrOpts.score === "number"
    ) {
      score = r2(scoreOrOpts.score);
    }
    return {
      playerName: p.playerName,
      country: p.country,
      age: p.age ?? null,
      pos: p.pos,
      club: p.club || null,
      caps: p.caps,
      intlGoals: p.intlGoals,
      height: p.wikiHeight ?? null,
      foot: p.wikiFoot ?? null,
      honoursTotal: (p.wikiHonours && p.wikiHonours.total) || 0,
      honours: p.wikiHonours || { ucl: 0, euro: 0, wc: 0, copa: 0, afc: 0, total: 0 },
      clubLayer: p.clubLayer || null,
      clubApps: p.clubLayer?.apps ?? null,
      clubGoals: p.clubLayer?.goals ?? null,
      clubAssists: p.clubLayer?.assists ?? null,
      clubSeason: p.clubLayer?.seasonLabel ?? p.wikiClub202526?.season ?? null,
      clubSource: p.clubLayer?.source ?? null,
      clubBlendNote: p.clubLayer?.blendNote ?? null,
      inUclKnockout2526:
        uclKoMatchSet2526ForPlayers.size > 0
          ? rosterPlayerInUclKnockoutSet(p.club || "", uclKoMatchSet2526ForPlayers)
          : false,
      valueProxy: Math.round(valueProxy(p) * 100) / 100,
      modelScore,
      score,
    };
  }

  const playerHighlights = {};
  for (const country of Object.keys(NT_PAGES)) {
    const list = playersEnriched.filter((p) => p.country === country);
    const scored = list.map((p) => ({ p, score: playerLatestFormScore(p) }));
    scored.sort((a, b) => b.score - a.score);
    playerHighlights[country] = scored.slice(0, 8).map(({ p }) => ({
      ...snapshotPlayer(p),
      wikiClub202526: p.wikiClub202526 || null,
    }));
  }

  const qfDeepDive = {};
  const qfWinners = bracket.qf.map((q) => q.winner);
  for (const country of qfWinners) {
    const list = playersEnriched.filter((p) => p.country === country);
    const teamRow = teamAgg.find((t) => t.country === country);
    const ranked = list
      .map((p) => ({ p, score: playerLatestFormScore(p) }))
      .sort((a, b) => b.score - a.score)
      .slice(0, 5)
      .map(({ p }) => snapshotPlayer(p));
    qfDeepDive[country] = {
      recentFormScore: teamRow?.recentFormScore ?? 0,
      recentFormFinishes: teamRow?.recentFormFinishes ?? {},
      blendedScore: teamRow?.blendedScore ?? 0,
      dataScore: teamRow?.dataScore ?? 0,
      clubSourceCounts: teamRow?.clubSourceCounts ?? {},
      weakSourceCount: teamRow?.weakSourceCount ?? 0,
      squadSize: teamRow?.squadSize ?? 0,
      topPlayers: ranked,
    };
  }

  const scoredForTopTable = playersEnriched.map((p) => ({
    p,
    tableScore: topPlayersTableScore(p),
  }));
  /** Every `star_anchors` name match is guaranteed a slot; remaining rows fill by table score. */
  const anchoredRows = scoredForTopTable.filter(
    ({ p }) => starAnchorTableBonus(p.playerName) > 0
  );
  const nonAnchoredRows = scoredForTopTable.filter(
    ({ p }) => starAnchorTableBonus(p.playerName) <= 0
  );
  nonAnchoredRows.sort((a, b) => b.tableScore - a.tableScore);
  anchoredRows.sort((a, b) => b.tableScore - a.tableScore);
  let topTableMerged;
  if (anchoredRows.length >= 100) {
    topTableMerged = anchoredRows.slice(0, 100);
  } else {
    const need = 100 - anchoredRows.length;
    topTableMerged = [...anchoredRows, ...nonAnchoredRows.slice(0, need)].sort(
      (a, b) => b.tableScore - a.tableScore
    );
  }
  const topPlayersGlobal = topTableMerged.map(({ p, tableScore }) =>
    snapshotPlayer(p, { score: tableScore })
  );

  const r16Roster = {};
  for (const country of Object.keys(NT_PAGES)) {
    const list = playersEnriched
      .filter((p) => p.country === country)
      .map((p) => ({
        p,
        score: playerLatestFormScore(p),
        vp: valueProxy(p),
      }))
      .sort((a, b) => b.vp - a.vp || b.score - a.score);
    r16Roster[country] = list.map(({ p }) => snapshotPlayer(p));
  }

  const modeledCountryList = Object.keys(NT_PAGES);
  const bracketGroupTeamsFlat = Object.values(GROUPS).flat();
  const uclSnapMeta = getUclRecentSnapshotMeta();
  const uefaSnapMeta = getUefaCompetitionsSnapshotMeta();
  const researchProvenance = {
    snapshot,
    wikipediaApiNote:
      "https://en.wikipedia.org/w/api.php — action=parse (squads, player pages); action=query revisions (optional competition snapshots from scripts/fetch_competition_snapshots.mjs).",
    uclRecentSources: UCL_RECENT_SOURCES,
    uefaCompSources: UEFA_COMP_SOURCES,
    wikiFetchBudget: fetchBudget,
    skipWikiClubCache,
    refetchWeakWikiClub,
    wikiClubFetchStats,
    uclSnapshot: uclSnapMeta,
    uefaSnapshot: uefaSnapMeta,
  };
  const forecastingAlgorithm = {
    generatedAt: new Date().toISOString(),
    ...getForecastingAlgorithmStatic(),
    computedCoverage: buildComputedCoverageGaps(
      teamAgg,
      modeledCountryList,
      bracketGroupTeamsFlat,
      missingReport.totals
    ),
    buildProvenance: {
      snapshot,
      wikiFetchBudget: fetchBudget,
      skipWikiClubCache,
      refetchWeakWikiClub,
      wikiClubFetchStats,
      uclDataSource: uclSnapMeta.used ? "data/ucl_recent_snapshot.json" : "ucl_recent.mjs static",
      uefaDataSource: uefaSnapMeta.used
        ? "data/uefa_competitions_snapshot.json"
        : "uefa_competitions.mjs static",
    },
  };
  fs.writeFileSync(
    path.join(DATA_DIR, "forecasting_algorithm.json"),
    JSON.stringify(forecastingAlgorithm, null, 2)
  );

  const embedded = {
    snapshot,
    teamAgg,
    playerHighlights,
    top3: top3Countries,
    top5Explanations,
    bracket,
    bracketNotes,
    missingByCountry,
    missingTotals: missingReport.totals,
    qfDeepDive,
    topPlayersGlobal,
    r16Roster,
    uefaCompetitions: {
      sources: UEFA_COMP_SOURCES,
      byCountry: uefaCompetitions,
    },
    uclRecent: {
      sources: UCL_RECENT_SOURCES,
      byCountry: Object.fromEntries(Object.keys(NT_PAGES).map((c) => [c, getUclRecent(c)])),
    },
    recentFormSources: RECENT_FORM_SOURCES,
    blendWeights: {
      recentForm: BLEND_W_RECENT_FORM,
      data: BLEND_W_DATA,
    },
    modelNotes: {
      en: {
        blend:
          "blendedScore = (4/9)×recentFormScore + (5/9)×dataScore. recentFormScore uses only WC 2022, Euro 2024, and Nations League 2024-25 (no WC 2018, no NL 2022-23). dataScore includes squadFormTop26 plus eliteTop11Form (mean of top-11 playerLatestFormScore); clubLayer uses 0.65×split 2025–26 + 0.35×calendar-2026 league row when both exist on the player’s Wikipedia club table. Federation UCL nation counts (ucl2526/2425) are a smaller structural tail. teamAgg carries uclKnockoutRoster2526/2425 (roster club string vs KO-phase club titles, diagnostic). Optional data/player_club_overrides.json; REQUIRE_CLUB_LAYER=1 fails the build if any player still lacks clubLayer. Long-run UEFA pedigree tables are not blended into dataScore.",
        wikiClub:
          "Unified club layer from Wikipedia only: 2025-26 split rows / calendar year / Liga MX halves / infobox fallback. Weak-source rows scaled by 0.5 before goals/apps enter the model. Each player additionally carries Wikipedia-derived height/foot and an honours trophy index used in valueProxy.",
        valueProxy:
          "Outfield: valueProxy = ((clubGoals + 0.7*clubAssists) + 0.06*clubApps + 1.5*honoursTotal) * ageWeight + 0.4*intlGoals. Goalkeepers: (0.12*clubApps + 1.5*honoursTotal) * ageWeight + 0.4*intlGoals from the same wiki club layer. Used when explicit market values aren't available.",
        dataScoreOverlap:
          "playerLatestFormScore already mixes international output with blended clubLayer stats; dataScore also includes nation-level intlGoals, intlCapsPerSlot, clubGoals, clubAppsPerSlot, clubGoalsPerApp, and defWork — deliberate double-counting so depth and efficiency get extra weight beyond the Top26/Top11 shape axes. eliteTop11Form is highly correlated with squadFormTop26 (same score, smaller head). teamAgg wikiLeagueGoals/Apps match clubLeague* (scoring totals), not raw wiki-only sums.",
        topPlayersTable:
          `Cross-country Top 100 table + bar chart: display score = playerLatestFormScore + ${TOP_PLAYERS_VP_WEIGHT}×valueProxy + starAnchorTableBonus(name), where starAnchorTableBonus = (51−consensusRank)×${STAR_TABLE_BONUS_PER_RANK} for folded-name matches to STAR_ANCHORS in star_anchors.mjs. **Every** anchor match on the modeled roster is guaranteed a row; remaining slots are the highest display scores among non-anchors. Does not affect squadFormTop26, eliteTop11Form, dataScore, or blendedScore. UI: Model = playerLatestFormScore; Table = display score.`,
      },
      zh: {
        blend: MODEL_NOTES_ZH.blend,
        wikiClub: MODEL_NOTES_ZH.wikiClub,
        valueProxy: MODEL_NOTES_ZH.valueProxy,
        dataScoreOverlap: MODEL_NOTES_ZH.dataScoreOverlap,
        topPlayersTable: MODEL_NOTES_ZH.topPlayersTable,
      },
    },
    zhLexicon: buildZhLexicon(playersEnriched),
    forecastingAlgorithm,
    researchProvenance,
  };

  const templatePath = path.join(OUT_DIR, "report_template.html");
  let tpl = fs.readFileSync(templatePath, "utf8");
  const safeJson = JSON.stringify(embedded).replace(/</g, "\\u003c");
  tpl = tpl.replace("__EMBEDDED_JSON__", safeJson);
  fs.writeFileSync(path.join(OUT_DIR, "index.html"), tpl);
  console.log("Wrote", path.join(DATA_DIR, "squads.json"), "and index.html");
  console.log("Top 3 (blended):", embedded.top3.join(", "));
  console.log("Wiki club cache:", wikiCachePath);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
