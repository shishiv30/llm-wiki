/**
 * Canonical forecasting / scoring specification for the WC-2026 illustrative report.
 * Consumed by build_report.mjs (embedded JSON + data/forecasting_algorithm.json).
 */
import {
  STAGE_POINTS,
  MEDAL_BONUS_POINTS,
  TOURNAMENT_WEIGHTS,
  RECENT_FORM_SOURCES,
} from "./recent_form.mjs";

/** Renormalized from former 0.4/0.5 after removing the narrative axis. */
export const BLEND_WEIGHTS = { recentForm: 4 / 9, data: 5 / 9 };

/** Linear weights on min–max normalized (0–100) features inside dataScore. Must sum to 1. */
export const DATA_SCORE_WEIGHTS = [
  {
    key: "ucl2526",
    weight: 0.18,
    rawMetric: "ucl2526Points",
    description:
      "Federation-level UCL 2025–26: weighted counts of clubs registered in each nation (R16→final). Structural depth only; player→national-team club output is in squadForm + league features plus uclKnockoutRoster2526 on teamAgg (diagnostic). Prefer data/ucl_recent_snapshot.json when present.",
  },
  {
    key: "ucl2425",
    weight: 0.02,
    rawMetric: "ucl2425Points",
    description: "Completed 2024-25 UCL season (same nation formula); low weight so the mix stays anchored on the current campaign.",
  },
  {
    key: "squadFormTop26",
    weight: 0.28,
    rawMetric: "squadFormTop26Mean",
    description:
      "Mean of the top 26 playerLatestFormScore on the modeled roster (player→nation): intl output + blended club league row (0.65×split 2025–26 + 0.35×calendar 2026 when both exist), age-weighted.",
  },
  {
    key: "eliteTop11Form",
    weight: 0.1,
    rawMetric: "eliteTop11Mean",
    description:
      "Mean of the top 11 playerLatestFormScore on the modeled roster (elite core / World Cup–sized group), same per-player formula as squadFormTop26.",
  },
  {
    key: "intlGoals",
    weight: 0.1,
    rawMetric: "Sum of intl goals over modeled squad",
    description: "Sum of Wikipedia squad table international goals.",
  },
  {
    key: "intlCapsPerSlot",
    weight: 0.05,
    rawMetric: "intlCaps / squadSize",
    description: "Average caps per roster slot (experience proxy).",
  },
  {
    key: "ageCurve",
    weight: 0.05,
    rawMetric: "Mean ageWeight(age) × 100",
    description:
      "Squad mean of age weights: age 24–29 → 1.0; 20–23 or 30–32 → 0.85; other numeric ages → 0.7; missing → 0.85.",
  },
  {
    key: "clubGoals",
    weight: 0.06,
    rawMetric: "clubLeagueGoals",
    description: "Sum of clubLayer league goals per roster (after split/2026 blend when applicable).",
  },
  {
    key: "clubAppsPerSlot",
    weight: 0.07,
    rawMetric: "clubLeagueApps / squadSize",
    description: "League apps per slot from clubLayer (after split/2026 blend when applicable).",
  },
  {
    key: "clubGoalsPerApp",
    weight: 0.06,
    rawMetric: "clubGoalsPerApp",
    description: "League goals per app (efficiency).",
  },
  {
    key: "defWork",
    weight: 0.02,
    rawMetric: "defWorkComposite",
    description:
      "Outfield workload proxy: 2.75 × Σ clubLayer.apps (no Opta tackles); downweighted vs direct league production.",
  },
  {
    key: "gkComposite",
    weight: 0.01,
    rawMetric: "gkComposite",
    description:
      "GK saves + 5×clean sheets (zero without Opta) + Σ (GK clubLayer.apps or fallback wiki primary leagueApps × 0.42); aligned with blended clubLayer used in playerLatestFormScore for GKs.",
  },
];

const _dataScoreWeightSum = DATA_SCORE_WEIGHTS.reduce((s, x) => s + x.weight, 0);
if (Math.abs(_dataScoreWeightSum - 1) > 1e-9) {
  throw new Error(
    `forecast_spec.mjs: DATA_SCORE_WEIGHTS must sum to 1 (got ${_dataScoreWeightSum}).`
  );
}

export const UCL_NATION_SEASON_FORMULA =
  "weightedPoints = 4×nChampion + 2×nFinalists + 1×nSF + 0.5×nQF + 0.25×nR16 (counts of clubs from that nation in that season).";

export const UEFA_HISTORICAL_FORMULA =
  "weightedPoints = 1.0×(4×UCL_titles + 2×UCL_RU) + 0.7×(4×UEL_titles + 2×UEL_RU) + 0.4×(4×CWC_titles + 2×CWC_RU)";

export const RECENT_FORM_FORMULA =
  "recentFormScore = Σ_t ((STAGE_POINTS[stage_t]+MEDAL_BONUS[stage_t]) × TOURNAMENT_WEIGHTS[tournament_t]) / Σ_t TOURNAMENT_WEIGHTS[tournament_t]";

export const NORMALIZATION_NOTE =
  "Each dataScore input is min–max scaled to 0–100 across the 17 modeled nations; if all values equal, normalized score is 50.";

export const KNOCKOUT_RULE =
  "simulateBracket: group order by blendedScore; every knockout tie → higher blendedScore advances; third-place slots → highest blendedScore among eligible thirds without reuse.";

export const BRACKET_UNMODELED_DEFAULT_SCORE = 31;

export const WEAK_WIKI_SOURCES = [
  "infobox_senior_stint",
  "stale_wikipedia_last_row",
  "most_recent_fallback",
];
export const WEAK_SOURCE_SCALE = 0.5;

/** Declared limitations (not computed). */
export const KNOWN_OMISSIONS_STATIC = [
  "No FIFA world ranking, no Elo, no betting odds or implied probabilities.",
  "No injury, suspension, or lineup uncertainty.",
  "No women’s or youth competitions; senior men’s squads only.",
  "UCL nation counts are Wikipedia snapshots (not live API). `uclKnockoutRoster2526/2425` matches squad-table club strings to KO-phase club titles — fuzzy text match, not UEFA squad lists.",
  "Optional `data/player_club_overrides.json` keyed by `wikiSlug` can supply club apps/goals/assists when Wikipedia is incomplete; set `REQUIRE_CLUB_LAYER=1` to fail the build if any modeled player still lacks clubLayer after wiki + overrides.",
  "Long-run UEFA club pedigree (uefa_competitions.mjs) is shown in the report for context only — it is not blended into dataScore.",
  "CONMEBOL and other non-UEFA nations typically have 0 on recent-season UCL nation counts by construction.",
  "World Cup 2026 qualification standings and final draw are not modeled as a separate quantitative axis—only wiki-based path + inferred groups for bracket wiring.",
  "Deliberate dataScore overlap: playerLatestFormScore (in squadFormTop26 + eliteTop11Form) already folds intl goals/caps and blended clubLayer production. Nation-level axes intlGoals, intlCapsPerSlot, clubGoals, clubAppsPerSlot, clubGoalsPerApp, and defWork re-enter related signals by design; eliteTop11Form uses the same score as Top26 but on the top-11 subset (high correlation with squadFormTop26). Treat dataScore as a weighted composite, not independent causal factors.",
];

/**
 * @param {object[]} teamAgg
 * @param {string[]} modeledCountries
 * @param {string[]} bracketGroupTeams — flattened GROUPS values
 * @param {{ stillMissing?: number }} missingTotals
 */
export function buildComputedCoverageGaps(teamAgg, modeledCountries, bracketGroupTeams, missingTotals) {
  const modeled = new Set(modeledCountries);
  const gaps = [];

  const stillMissing = missingTotals?.stillMissing ?? 0;
  gaps.push({
    code: "club_layer_coverage",
    severity: stillMissing > 0 ? "warning" : "ok",
    playersStillMissingClubLayer: stillMissing,
    detail:
      stillMissing > 0
        ? "Some players lack a usable Wikipedia club row after enrichment."
        : "All modeled players have at least one club-layer source.",
  });

  const highWeak = teamAgg
    .filter((t) => (t.weakRatio ?? 0) >= 0.4)
    .map((t) => ({ country: t.country, weakRatio: t.weakRatio }));
  gaps.push({
    code: "high_weak_wikipedia_club",
    severity: highWeak.length ? "info" : "ok",
    nations: highWeak,
    detail:
      "Weak Wikipedia club sources are scaled by 0.5 before entering goals/apps; high share reduces reliability of club sub-scores.",
  });

  const bracketOnly = [...new Set(bracketGroupTeams.filter((c) => !modeled.has(c)))].sort();
  gaps.push({
    code: "bracket_teams_without_full_squad_model",
    severity: "info",
    nations: bracketOnly,
    defaultBlendedScore: BRACKET_UNMODELED_DEFAULT_SCORE,
    detail:
      "Teams appearing in bracket_sim GROUPS but not in the 17-nation squad build use a constant blended score for ordering (see bracket_sim.mjs getBlended).",
  });

  const zeroUcl = teamAgg
    .filter((t) => (t.ucl2526Points || 0) + (t.ucl2425Points || 0) === 0)
    .map((t) => t.country);
  gaps.push({
    code: "zero_recent_ucl_nation_points",
    severity: "info",
    nations: zeroUcl,
    detail: "Expected for nations with no clubs in the static UCL KO count tables for 2024-25 and 2025-26.",
  });

  return gaps;
}

export function getForecastingAlgorithmStatic() {
  return {
    reportType: "Deterministic illustrative forecast (not calibrated probabilities).",
    blendedScore: {
      formula: `blendedScore = ${BLEND_WEIGHTS.recentForm}×recentFormScore + ${BLEND_WEIGHTS.data}×dataScore`,
      weights: BLEND_WEIGHTS,
      inputScales: "recentFormScore and dataScore are each on 0–100 before blending.",
    },
    recentFormScore: {
      formula: RECENT_FORM_FORMULA,
      stagePoints: STAGE_POINTS,
      medalBonusPoints: MEDAL_BONUS_POINTS,
      tournamentWeights: TOURNAMENT_WEIGHTS,
      sources: RECENT_FORM_SOURCES,
      conmebolNote:
        "Brazil and Argentina use only the World Cup 2022 row in the recent-form axis (no Euro / Nations League).",
    },
    dataScore: {
      formula: "dataScore = Σ weight_i × normalize_i(feature_i)",
      normalizationNote: NORMALIZATION_NOTE,
      linearWeights: DATA_SCORE_WEIGHTS,
    },
    uclNationSeasonPoints: {
      formula: UCL_NATION_SEASON_FORMULA,
      rosterOverlapField:
        "Per nation in teamAgg: uclKnockoutRoster2526 / uclKnockoutRoster2425 = count of modeled roster players whose Wikipedia squad `club` cell matches a club title from the same season’s KO-phase Sports series list in ucl_recent_snapshot.json (player→nation diagnostic; not a separate dataScore axis).",
    },
    /** Same weighting as the pedigree table in the report; not a dataScore axis. */
    uefaHistoricalClub: {
      formula: UEFA_HISTORICAL_FORMULA,
      contextOnly:
        "Shown in the UEFA finals-by-nation section for reader context only — not blended into dataScore.",
    },
    playerLevel: {
      clubLayerBlend:
        "When wiki primary row is split_2025_26 and a calendar-year 2026 league row exists on the same club table, club apps/goals/assists in clubLayer use 0.65×(split 2025–26) + 0.35×(calendar 2026); otherwise the primary row only. manual_override skips blend.",
      eliteTop11Mean:
        "Mean of the 11 highest playerLatestFormScore values on the modeled roster (elite core).",
      squadFormTop26Mean:
        "Average of the 26 highest playerLatestFormScore values on the modeled roster (same per-player formula as highlights tables).",
      playerLatestFormScoreOutfield:
        "(intlGoals×1.8 + caps×0.045 + clubGoals×0.8 + clubAssists×0.5 + clubApps×0.08) × ageWeight",
      playerLatestFormScoreGkWiki:
        "(intlGoals×1.8 + caps×0.045 + clubApps×0.15) × ageWeight (club apps from clubLayer: blended split_2025_26 + calendar 2026 when applicable, else wiki primary row)",
      deliberateDataScoreOverlap:
        "squadFormTop26 and eliteTop11Form are min–max normalized means of the same per-player score (Top11 ⊂ Top26). Separate weighted axes (intlGoals, clubGoals, clubAppsPerSlot, clubGoalsPerApp, defWork, intlCapsPerSlot) partially duplicate information already inside playerLatestFormScore — intentional; interpret relative weights, not orthogonality.",
      valueProxyOutfield:
        "((clubGoals + 0.7×clubAssists) + 0.06×clubApps + 1.5×honoursTotal) × ageWeight + 0.4×intlGoals",
      valueProxyGk:
        "(0.12×clubApps + 1.5×honoursTotal) × ageWeight + 0.4×intlGoals (Wikipedia club layer)",
    },
    knockoutSimulation: {
      rule: KNOCKOUT_RULE,
      unmodeledDefaultScore: BRACKET_UNMODELED_DEFAULT_SCORE,
    },
    weakClubLayer: {
      sources: WEAK_WIKI_SOURCES,
      scale: WEAK_SOURCE_SCALE,
    },
    knownOmissions: KNOWN_OMISSIONS_STATIC,
  };
}
