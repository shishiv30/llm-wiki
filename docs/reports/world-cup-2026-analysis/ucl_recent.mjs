/**
 * Recent UCL signal by nation (UEFA Champions League).
 * **2025–26** is the primary season for the model (knockout into the **June 2026 final**).
 * **2024–25** is retained only as a small secondary signal in dataScore.
 * Nation counts = clubs from that country reaching each round (Wikipedia tables).
 * Snapshot may also include `knockoutClubs202526` / `knockoutClubs202425` (wiki titles from
 * KO-phase Sports series) for roster↔club matching in `ucl_roster_overlap.mjs` (player→nation).
 *
 * Optional `data/ucl_recent_snapshot.json` from `scripts/fetch_competition_snapshots.mjs`
 * overrides per-nation rows; static fallbacks below mirror the last checked snapshot.
 */
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const UCL_SNAPSHOT_PATH = path.join(__dirname, "data", "ucl_recent_snapshot.json");

export const UCL_RECENT_SOURCES = {
  season202526: "https://en.wikipedia.org/wiki/2025%E2%80%9326_UEFA_Champions_League",
  season202425: "https://en.wikipedia.org/wiki/2024%E2%80%9325_UEFA_Champions_League",
};

function weightedPoints(r) {
  return (
    (r.champion || 0) * 4 +
    (r.finalists || 0) * 2 +
    (r.sf || 0) * 1 +
    (r.qf || 0) * 0.5 +
    (r.r16 || 0) * 0.25
  );
}

/** Static fallback aligned with `data/ucl_recent_snapshot.json` (2025-26 KO phase). */
export const UCL_2025_26_BY_NATION = {
  England: { r16: 6, qf: 2, sf: 1, finalists: 1, champion: 0 },
  Spain: { r16: 3, qf: 3, sf: 1, finalists: 0, champion: 0 },
  Germany: { r16: 2, qf: 1, sf: 1, finalists: 0, champion: 0 },
  France: { r16: 1, qf: 1, sf: 1, finalists: 1, champion: 0 },
  Italy: { r16: 1, qf: 0, sf: 0, finalists: 0, champion: 0 },
  Portugal: { r16: 1, qf: 1, sf: 0, finalists: 0, champion: 0 },
  Belgium: { r16: 0, qf: 0, sf: 0, finalists: 0, champion: 0 },
  Netherlands: { r16: 0, qf: 0, sf: 0, finalists: 0, champion: 0 },
  Norway: { r16: 1, qf: 0, sf: 0, finalists: 0, champion: 0 },
  Croatia: { r16: 0, qf: 0, sf: 0, finalists: 0, champion: 0 },
  Argentina: { r16: 0, qf: 0, sf: 0, finalists: 0, champion: 0 },
  Brazil: { r16: 0, qf: 0, sf: 0, finalists: 0, champion: 0 },
};

export const UCL_2024_25_BY_NATION = {
  England: { r16: 4, qf: 2, sf: 1, finalists: 0, champion: 0 },
  Spain: { r16: 3, qf: 2, sf: 1, finalists: 0, champion: 0 },
  Germany: { r16: 3, qf: 2, sf: 0, finalists: 0, champion: 0 },
  France: { r16: 4, qf: 1, sf: 1, finalists: 1, champion: 1 },
  Italy: { r16: 4, qf: 1, sf: 1, finalists: 1, champion: 0 },
  Portugal: { r16: 2, qf: 0, sf: 0, finalists: 0, champion: 0 },
  Belgium: { r16: 1, qf: 1, sf: 0, finalists: 0, champion: 0 },
  Netherlands: { r16: 2, qf: 1, sf: 0, finalists: 0, champion: 0 },
  Norway: { r16: 0, qf: 0, sf: 0, finalists: 0, champion: 0 },
  Croatia: { r16: 0, qf: 0, sf: 0, finalists: 0, champion: 0 },
  Argentina: { r16: 0, qf: 0, sf: 0, finalists: 0, champion: 0 },
  Brazil: { r16: 0, qf: 0, sf: 0, finalists: 0, champion: 0 },
};

let _uclSnapshot = undefined;

function readUclSnapshotFile() {
  if (_uclSnapshot !== undefined) return _uclSnapshot;
  try {
    if (!fs.existsSync(UCL_SNAPSHOT_PATH)) {
      _uclSnapshot = null;
      return null;
    }
    const j = JSON.parse(fs.readFileSync(UCL_SNAPSHOT_PATH, "utf8"));
    if (j && typeof j === "object" && j.error) {
      _uclSnapshot = null;
      return null;
    }
    if (
      j &&
      j.season202526 &&
      j.season202425 &&
      typeof j.season202526 === "object" &&
      typeof j.season202425 === "object"
    ) {
      _uclSnapshot = j;
      return j;
    }
  } catch {
    /* ignore */
  }
  _uclSnapshot = null;
  return null;
}

/** @param {Record<string, object>} staticTable */
function mergeSeasonFromSnapshot(staticTable, snapSeason) {
  if (!snapSeason || typeof snapSeason !== "object") return staticTable;
  const out = { ...staticTable };
  for (const nation of Object.keys(staticTable)) {
    const row = snapSeason[nation];
    if (row && typeof row === "object") {
      out[nation] = {
        r16: Number(row.r16) || 0,
        qf: Number(row.qf) || 0,
        sf: Number(row.sf) || 0,
        finalists: Number(row.finalists) || 0,
        champion: Number(row.champion) || 0,
      };
    }
  }
  return out;
}

function effective2526() {
  const snap = readUclSnapshotFile();
  return mergeSeasonFromSnapshot(UCL_2025_26_BY_NATION, snap?.season202526);
}

function effective2425() {
  const snap = readUclSnapshotFile();
  return mergeSeasonFromSnapshot(UCL_2024_25_BY_NATION, snap?.season202425);
}

export function getUclRecentSnapshotMeta() {
  const snap = readUclSnapshotFile();
  if (!snap)
    return {
      used: false,
      path: UCL_SNAPSHOT_PATH,
    };
  const k2526 = snap.knockoutClubs202526;
  const k2425 = snap.knockoutClubs202425;
  return {
    used: true,
    generatedAt: snap.generatedAt || null,
    parseNotes: snap.parseNotes || null,
    sources: snap.sources || null,
    path: UCL_SNAPSHOT_PATH,
    knockoutClubs202526Count: Array.isArray(k2526) ? k2526.length : 0,
    knockoutClubs202425Count: Array.isArray(k2425) ? k2425.length : 0,
  };
}

/** @returns {string[]} Wikipedia club titles from KO-phase Sports series (empty if snapshot missing). */
export function getUclKnockoutClubTitles2526() {
  const snap = readUclSnapshotFile();
  const a = snap?.knockoutClubs202526;
  return Array.isArray(a) ? a : [];
}

/** @returns {string[]} */
export function getUclKnockoutClubTitles2425() {
  const snap = readUclSnapshotFile();
  const a = snap?.knockoutClubs202425;
  return Array.isArray(a) ? a : [];
}

export function getUclRecent(country) {
  const t2526 = effective2526();
  const t2425 = effective2425();
  const s2526 = t2526[country] || {
    r16: 0,
    qf: 0,
    sf: 0,
    finalists: 0,
    champion: 0,
  };
  const s2425 = t2425[country] || {
    r16: 0,
    qf: 0,
    sf: 0,
    finalists: 0,
    champion: 0,
  };
  return {
    season202526: { ...s2526, weightedPoints: Math.round(weightedPoints(s2526) * 100) / 100 },
    season202425: { ...s2425, weightedPoints: Math.round(weightedPoints(s2425) * 100) / 100 },
  };
}
