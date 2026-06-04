/**
 * Recent-form axis: national-team results from **2022 onward only** (no WC 2018,
 * no Nations League 2022–23). Tournaments included:
 *  - FIFA World Cup 2022 (Qatar)
 *  - UEFA Euro 2024
 *  - UEFA Nations League 2024–25 (including June 2025 finals / league-phase honours)
 *
 * recentFormScore = weighted mean across tournaments the country played.
 * Champion / Final rows get MEDAL_BONUS_POINTS on top of STAGE_POINTS.
 *
 * CONMEBOL sides (Brazil, Argentina) use **World Cup 2022 only** in this axis.
 */

export const STAGE_POINTS = {
  Champion: 100,
  Final: 80,
  Third: 72,
  Fourth: 56,
  SF: 60,
  QF: 40,
  R16: 20,
  Group: 10,
  /** Won 2024-25 NL league-phase group (e.g. promoted from League B). */
  LeaguePhase1st: 44,
  DNQ: 0,
};

/** Extra stage points for 1st / 2nd (national team). */
export const MEDAL_BONUS_POINTS = {
  Champion: 22,
  Final: 14,
  Third: 10,
  Fourth: 4,
};

/** Time weights: Euro 2024 and WC 2022 highest; NL 2024–25 strong 2025 signal. */
export const TOURNAMENT_WEIGHTS = {
  "WC 2022": 3.45,
  "Euro 2024": 4.85,
  "Nations League 2024-25": 3.55,
};

/** Wikipedia sources (audit trail). */
export const RECENT_FORM_SOURCES = {
  wc2022: "https://en.wikipedia.org/wiki/2022_FIFA_World_Cup",
  euro2024: "https://en.wikipedia.org/wiki/UEFA_Euro_2024",
  nationsLeague2425Finals: "https://en.wikipedia.org/wiki/2025_UEFA_Nations_League_Finals",
};

/**
 * Per-country tournament finishes, only for tournaments they competed in.
 * "DNQ" entries are omitted so they don't drag the average.
 */
export const TOURNAMENT_FINISHES = {
  Argentina: {
    "WC 2022": "Champion",
  },
  Brazil: {
    "WC 2022": "QF",
  },
  France: {
    "WC 2022": "Final",
    "Euro 2024": "SF",
    /** Lost SF vs Spain; won third-place match vs Germany (2025 finals). */
    "Nations League 2024-25": "Third",
  },
  England: {
    "WC 2022": "QF",
    "Euro 2024": "Final",
    /** League B Group 2 winners; promoted to League A 2026-27 (not June 2025 finals). */
    "Nations League 2024-25": "LeaguePhase1st",
  },
  Spain: {
    "WC 2022": "R16",
    "Euro 2024": "Champion",
    "Nations League 2024-25": "Final",
  },
  Portugal: {
    "WC 2022": "QF",
    "Euro 2024": "QF",
    "Nations League 2024-25": "Champion",
  },
  Germany: {
    "WC 2022": "Group",
    "Euro 2024": "QF",
    /** Host of June 2025 finals; lost SF vs Portugal, fourth after TPP vs France. */
    "Nations League 2024-25": "Fourth",
  },
  Netherlands: {
    "WC 2022": "QF",
    "Euro 2024": "SF",
    /** Did not reach June 2025 finals; League A group phase. */
    "Nations League 2024-25": "Group",
  },
  Norway: {
    /** League B group winners 2024-25; promoted with England et al. */
    "Nations League 2024-25": "LeaguePhase1st",
  },
  Belgium: {
    "WC 2022": "Group",
    "Euro 2024": "R16",
    "Nations League 2024-25": "Group",
  },
  Croatia: {
    "WC 2022": "SF",
    "Euro 2024": "Group",
    "Nations League 2024-25": "Group",
  },
  Switzerland: {
    "WC 2022": "R16",
    "Euro 2024": "QF",
    "Nations League 2024-25": "Group",
  },
  Morocco: {
    "WC 2022": "SF",
  },
  USA: {
    "WC 2022": "R16",
  },
  Mexico: {
    "WC 2022": "Group",
  },
  Japan: {
    "WC 2022": "R16",
  },
  Uruguay: {
    "WC 2022": "Group",
  },
};

export function computeRecentFormScore(country) {
  const finishes = TOURNAMENT_FINISHES[country];
  if (!finishes) {
    return {
      score: 0,
      finishes: {},
      terms: [],
      weightSum: 0,
      numeratorSum: 0,
    };
  }
  const entries = Object.entries(finishes);
  if (!entries.length) {
    return {
      score: 0,
      finishes,
      terms: [],
      weightSum: 0,
      numeratorSum: 0,
    };
  }
  const terms = [];
  let numeratorSum = 0;
  let weightSum = 0;
  for (const [tournament, stage] of entries) {
    const basePoints = STAGE_POINTS[stage] ?? 0;
    const medalBonus = MEDAL_BONUS_POINTS[stage] ?? 0;
    const points = basePoints + medalBonus;
    const weight = TOURNAMENT_WEIGHTS[tournament] ?? 1;
    const weightedProduct = points * weight;
    numeratorSum += weightedProduct;
    weightSum += weight;
    terms.push({
      tournament,
      stage,
      basePoints,
      medalBonus,
      points,
      weight,
      weightedProduct,
    });
  }
  const score = weightSum > 0 ? numeratorSum / weightSum : 0;
  return {
    score: Math.round(score * 10) / 10,
    finishes,
    terms,
    weightSum,
    numeratorSum,
  };
}

export function buildRecentFormTable(countries) {
  const out = {};
  for (const c of countries) {
    out[c] = computeRecentFormScore(c);
  }
  return out;
}
