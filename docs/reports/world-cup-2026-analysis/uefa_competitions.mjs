/**
 * UEFA club competition pedigree by nation (titles + runners-up),
 * sourced from Wikipedia competition summary pages.
 *
 * Sources:
 * - https://en.wikipedia.org/wiki/UEFA_Champions_League
 * - https://en.wikipedia.org/wiki/UEFA_Europa_League
 * - https://en.wikipedia.org/wiki/List_of_UEFA_Cup_Winners%27_Cup_finals
 *
 * Optional [`data/uefa_competitions_snapshot.json`](data/uefa_competitions_snapshot.json)
 * overrides pedigree tables when present and valid; see `scripts/fetch_competition_snapshots.mjs`.
 */
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const UEFA_SNAPSHOT_PATH = path.join(__dirname, "data", "uefa_competitions_snapshot.json");

export const UEFA_COMP_SOURCES = {
  championsLeague: "https://en.wikipedia.org/wiki/UEFA_Champions_League",
  europaLeague: "https://en.wikipedia.org/wiki/UEFA_Europa_League",
  cupWinnersCup: "https://en.wikipedia.org/wiki/List_of_UEFA_Cup_Winners%27_Cup_finals",
};

const UCL_BY_NATION = {
  Spain: { titles: 20, runnersUp: 11 },
  England: { titles: 15, runnersUp: 11 },
  Italy: { titles: 12, runnersUp: 18 },
  Germany: { titles: 8, runnersUp: 11 },
  Netherlands: { titles: 6, runnersUp: 2 },
  Portugal: { titles: 4, runnersUp: 5 },
  France: { titles: 2, runnersUp: 6 },
  Belgium: { titles: 0, runnersUp: 1 },
};

const UEL_BY_NATION = {
  Spain: { titles: 14, runnersUp: 5 },
  England: { titles: 10, runnersUp: 9 },
  Italy: { titles: 10, runnersUp: 8 },
  Germany: { titles: 7, runnersUp: 9 },
  Netherlands: { titles: 4, runnersUp: 3 },
  Portugal: { titles: 2, runnersUp: 5 },
  Belgium: { titles: 1, runnersUp: 2 },
  France: { titles: 0, runnersUp: 5 },
  Switzerland: { titles: 0, runnersUp: 1 },
};

/** Exported for `scripts/fetch_competition_snapshots.mjs` (no single aggregate table on English Wikipedia). */
export const STATIC_CWC_PEDIGREE = {
  England: { titles: 8, runnersUp: 5 },
  Spain: { titles: 7, runnersUp: 7 },
  Italy: { titles: 7, runnersUp: 4 },
  Germany: { titles: 4, runnersUp: 4 },
  Belgium: { titles: 3, runnersUp: 4 },
  France: { titles: 1, runnersUp: 2 },
  Netherlands: { titles: 1, runnersUp: 1 },
  Portugal: { titles: 1, runnersUp: 1 },
};

const CWC_BY_NATION = STATIC_CWC_PEDIGREE;

let _uefaSnapshot = undefined;

function readUefaSnapshotFile() {
  if (_uefaSnapshot !== undefined) return _uefaSnapshot;
  try {
    if (!fs.existsSync(UEFA_SNAPSHOT_PATH)) {
      _uefaSnapshot = null;
      return null;
    }
    const j = JSON.parse(fs.readFileSync(UEFA_SNAPSHOT_PATH, "utf8"));
    if (j && typeof j === "object" && j.error) {
      _uefaSnapshot = null;
      return null;
    }
    if (j && j.ucl && j.uel && j.cwc && typeof j.ucl === "object") {
      _uefaSnapshot = j;
      return j;
    }
  } catch {
    /* ignore */
  }
  _uefaSnapshot = null;
  return null;
}

function isValidRow(v) {
  return (
    v &&
    typeof v === "object" &&
    Number.isFinite(Number(v.titles)) &&
    Number.isFinite(Number(v.runnersUp))
  );
}

/** @param {Record<string, {titles:number, runnersUp:number}>} staticTable */
function mergePedigreeTable(staticTable, snapTable) {
  if (!snapTable || typeof snapTable !== "object") return staticTable;
  const out = { ...staticTable };
  for (const nation of Object.keys(staticTable)) {
    const row = snapTable[nation];
    if (isValidRow(row)) {
      out[nation] = {
        titles: Number(row.titles),
        runnersUp: Number(row.runnersUp),
      };
    }
  }
  return out;
}

function effectiveUclTable() {
  const snap = readUefaSnapshotFile();
  return mergePedigreeTable(UCL_BY_NATION, snap?.ucl);
}

function effectiveUelTable() {
  const snap = readUefaSnapshotFile();
  return mergePedigreeTable(UEL_BY_NATION, snap?.uel);
}

function effectiveCwcTable() {
  const snap = readUefaSnapshotFile();
  return mergePedigreeTable(CWC_BY_NATION, snap?.cwc);
}

export function getUefaCompetitionsSnapshotMeta() {
  const snap = readUefaSnapshotFile();
  if (!snap)
    return {
      used: false,
      path: UEFA_SNAPSHOT_PATH,
    };
  return {
    used: true,
    generatedAt: snap.generatedAt || null,
    parseNotes: snap.parseNotes || null,
    sources: snap.sources || null,
    path: UEFA_SNAPSHOT_PATH,
  };
}

function getCompRow(table, country) {
  return table[country] || { titles: 0, runnersUp: 0 };
}

export function buildUefaCompetitionsTable(countries) {
  const uclT = effectiveUclTable();
  const uelT = effectiveUelTable();
  const cwcT = effectiveCwcTable();
  const out = {};
  for (const country of countries) {
    const ucl = getCompRow(uclT, country);
    const uel = getCompRow(uelT, country);
    const cwc = getCompRow(cwcT, country);

    const weightedPoints =
      1.0 * (ucl.titles * 4 + ucl.runnersUp * 2) +
      0.7 * (uel.titles * 4 + uel.runnersUp * 2) +
      0.4 * (cwc.titles * 4 + cwc.runnersUp * 2);

    out[country] = {
      ucl,
      uel,
      cwc,
      weightedPoints: Math.round(weightedPoints * 10) / 10,
    };
  }
  return out;
}
