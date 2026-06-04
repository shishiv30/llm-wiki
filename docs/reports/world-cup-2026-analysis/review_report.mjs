#!/usr/bin/env node
/**
 * Consistency checks for world-cup-2026-analysis outputs.
 * Run from repo root: node docs/reports/world-cup-2026-analysis/review_report.mjs
 */
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { DATA_SCORE_WEIGHTS } from "./forecast_spec.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA = path.join(__dirname, "data");
const REPO_ROOT = path.resolve(__dirname, "..", "..", "..");
const HTML_PATH = path.join(__dirname, "index.html");
const EURO_WIKI_PATH = path.join(
  REPO_ROOT,
  "wiki",
  "interests",
  "soccer",
  "data",
  "tournaments",
  "uefa-euro-2024.md"
);

/** Normalize en-dash and ignore (p)/penalty markers so wiki + report fixtures compare cleanly. */
function normFixture(s) {
  return s
    .replace(/–/g, "-")
    .replace(/\s*\(p\)\s*/gi, " ")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();
}

function checkContentDrift(html, issues) {
  if (!html) return;

  const euroBlock = html.match(
    /const\s+EURO_KNOCKOUT_ROWS\s*=\s*\{([\s\S]*?)\};/
  );
  if (!euroBlock) {
    issues.push("EURO_KNOCKOUT_ROWS literal not found in index.html");
  } else {
    const wiki = fs.existsSync(EURO_WIKI_PATH) ? fs.readFileSync(EURO_WIKI_PATH, "utf8") : "";
    if (!wiki) {
      issues.push(`info: ${EURO_WIKI_PATH} not present; Euro knockout cross-check skipped.`);
    } else {
      const wikiNorm = normFixture(wiki);
      const enRows = euroBlock[1].match(/en\s*:\s*\[([\s\S]*?)\]\s*,/);
      const enRaw = enRows ? enRows[1] : "";
      const fixtureRe = /([A-Z][\w .'’-]+ \d+[–-]\d+(?:\s*\(p\))?\s+[A-Z][\w .'’-]+)/g;
      const fixtures = enRaw.match(fixtureRe) || [];
      for (const fx of fixtures) {
        const want = normFixture(fx);
        const teamA = want.split(/\s+\d/)[0].trim();
        const after = want.match(/\d+-\d+\s+(.*)$/);
        const teamB = after ? after[1].trim() : "";
        const score = (want.match(/\d+-\d+/) || [""])[0];
        if (!score || !teamA || !teamB) continue;
        const flat = wikiNorm.replace(/\|/g, " ").replace(/\s+/g, " ");
        const fwd = `${teamA} ${score} ${teamB}`;
        const rev = `${teamB} ${score.split("-").reverse().join("-")} ${teamA}`;
        if (!flat.includes(fwd) && !flat.includes(rev)) {
          issues.push(`EURO_KNOCKOUT_ROWS fixture not found in wiki: "${fx}"`);
        }
      }
    }
  }

  if (html.includes("intlGoals × 3 + caps × 0.08")) {
    issues.push(
      "p-qf-desc still references legacy formula 'intlGoals × 3 + caps × 0.08' — must describe playerLatestFormScore."
    );
  }
  if (!/playerLatestFormScore/.test(html)) {
    issues.push("p-qf-desc no longer mentions playerLatestFormScore — copy/code drift.");
  }

  const dateBlock = html.match(/const\s+DATE_ROWS\s*=\s*\{([\s\S]*?)\};/);
  if (!dateBlock) {
    issues.push("DATE_ROWS literal not found in index.html");
  } else {
    if (!/Third-?place/i.test(dateBlock[1])) {
      issues.push("DATE_ROWS missing English third-place play-off row.");
    }
    if (!dateBlock[1].includes("三、四名决赛") && !/三.*四.*名.*决赛/.test(dateBlock[1])) {
      issues.push("DATE_ROWS missing Chinese third-place row (三、四名决赛).");
    }
  }

  const seedM = html.match(/<script[^>]*id=["']seed["'][^>]*>([\s\S]*?)<\/script>/i);
  if (!seedM) {
    issues.push('index.html: <script id="seed"> block not found');
  } else {
    let D;
    try {
      D = JSON.parse(seedM[1].trim());
    } catch (e) {
      issues.push(`index.html seed JSON parse error: ${e.message}`);
      D = null;
    }
    if (D) {
      const bn = D.bracketNotes;
      if (!bn || typeof bn !== "object" || Array.isArray(bn)) {
        issues.push("embedded bracketNotes must be { en: string[], zh: string[] }");
      } else if (!Array.isArray(bn.en) || !Array.isArray(bn.zh)) {
        issues.push("embedded bracketNotes.en / .zh must be arrays");
      } else if (bn.en.length !== bn.zh.length) {
        issues.push(
          `embedded bracketNotes en/zh length mismatch: ${bn.en.length} vs ${bn.zh.length}`
        );
      }
      const mn = D.modelNotes;
      if (!mn?.en || !mn?.zh) {
        issues.push("embedded modelNotes must have en and zh objects");
      } else {
        for (const k of ["blend", "wikiClub", "valueProxy", "dataScoreOverlap"]) {
          if (typeof mn.en[k] !== "string" || typeof mn.zh[k] !== "string") {
            issues.push(`embedded modelNotes missing string key ${k} in en or zh`);
          }
        }
      }
      if (!D.zhLexicon || typeof D.zhLexicon.clubs !== "object") {
        issues.push("embedded zhLexicon.clubs missing");
      }
      const rp = D.researchProvenance;
      if (!rp || typeof rp !== "object") {
        issues.push("embedded researchProvenance missing");
      } else {
        for (const k of [
          "snapshot",
          "wikiFetchBudget",
          "wikiClubFetchStats",
          "uclSnapshot",
          "uefaSnapshot",
        ]) {
          if (!(k in rp)) {
            issues.push(`researchProvenance missing key: ${k}`);
          }
        }
      }
      const fa = D.forecastingAlgorithm;
      if (!fa?.buildProvenance || typeof fa.buildProvenance !== "object") {
        issues.push("forecastingAlgorithm.buildProvenance missing in seed JSON");
      }
      if (!Array.isArray(D.teamAgg) || !D.teamAgg.length) {
        issues.push("embedded teamAgg missing or empty");
      } else {
        const t0 = D.teamAgg[0];
        if (!t0.blendBreakdown || typeof t0.blendBreakdown !== "object") {
          issues.push("teamAgg row missing blendBreakdown");
        }
        if (!Array.isArray(t0.dataScoreBreakdown) || t0.dataScoreBreakdown.length !== 12) {
          issues.push(
            `teamAgg row expected dataScoreBreakdown length 12, got ${t0.dataScoreBreakdown?.length}`
          );
        }
        if (!t0.recentFormBreakdown || !Array.isArray(t0.recentFormBreakdown.terms)) {
          issues.push("teamAgg row missing recentFormBreakdown.terms");
        }
      }
    }
  }
}

function main() {
  const issues = [];
  const wSum = DATA_SCORE_WEIGHTS.reduce((s, x) => s + x.weight, 0);
  if (Math.abs(wSum - 1) > 1e-9) {
    issues.push(`forecast_spec DATA_SCORE_WEIGHTS sum must be 1, got ${wSum}`);
  }
  const weightByKey = Object.fromEntries(DATA_SCORE_WEIGHTS.map((x) => [x.key, x.weight]));
  if ((weightByKey.squadFormTop26 || 0) <= 0.22 || (weightByKey.eliteTop11Form || 0) <= 0.06) {
    issues.push(
      "forecast_spec player-performance weights must be moderately increased above previous squadFormTop26=0.22 and eliteTop11Form=0.06 baselines."
    );
  }
  if ((weightByKey.squadFormTop26 || 0) + (weightByKey.eliteTop11Form || 0) < 0.38) {
    issues.push("forecast_spec player-performance axes must carry at least 0.38 of dataScore.");
  }
  const teamPath = path.join(DATA, "team_aggregate.json");
  const bracketPath = path.join(DATA, "bracket.json");
  if (!fs.existsSync(teamPath)) {
    issues.push(`Missing ${teamPath} — run build_report.mjs first.`);
    fs.writeFileSync(
      path.join(DATA, "review.json"),
      JSON.stringify({ ok: false, issues, generated: new Date().toISOString() }, null, 2)
    );
    console.error(issues.join("\n"));
    process.exit(1);
  }
  const teamAgg = JSON.parse(fs.readFileSync(teamPath, "utf8"));
  if (!fs.existsSync(bracketPath)) {
    issues.push(`Missing ${bracketPath} — run build_report.mjs first.`);
  }

  const top3 = [...teamAgg]
    .sort((a, b) => b.blendedScore - a.blendedScore)
    .slice(0, 3)
    .map((t) => t.country);

  let bracket = null;
  if (fs.existsSync(bracketPath)) {
    bracket = JSON.parse(fs.readFileSync(bracketPath, "utf8"));
  }

  for (const t of teamAgg) {
    if (typeof t.dataScore !== "number" || t.dataScore < 0) {
      issues.push(`Invalid dataScore for ${t.country}: ${t.dataScore}`);
    }
    if (typeof t.blendedScore !== "number") {
      issues.push(`Invalid blendedScore for ${t.country}`);
    }
    if (typeof t.recentFormScore !== "number") {
      issues.push(`Missing recentFormScore for ${t.country}`);
    }
    if (typeof t.weakRatio === "number" && t.weakRatio > 0.25) {
      issues.push(
        `info: ${t.country} has weakRatio ${t.weakRatio} — over 25% of its squad relies on cumulative-career or stale Wikipedia rows.`
      );
    }
  }

  if (bracket) {
    if (!Array.isArray(bracket.sf) || bracket.sf.length !== 2) {
      issues.push(`Expected bracket.sf length 2, got ${bracket.sf?.length}`);
    }
    if (!bracket.final?.winner) {
      issues.push("bracket.final.winner missing");
    }
    const qfWinners = (bracket.qf || []).map((q) => q.winner);
    const inQf = top3.filter((c) => qfWinners.includes(c));
    if (inQf.length < 2 && top3.length === 3) {
      issues.push(
        `info: only ${inQf.length} of blended top 3 (${top3.join(", ")}) appear in QF winners [${qfWinners.join(", ")}] — expected when top-3 sides collide in R16.`
      );
    }
    const storedTop3Qf = bracket.top3InQuarterFinals || [];
    const mismatch = inQf.sort().join(",") !== [...storedTop3Qf].sort().join(",");
    if (mismatch) {
      issues.push(
        `top3InQuarterFinals mismatch: recomputed [${inQf.join(", ")}] vs file [${storedTop3Qf.join(", ")}]`
      );
    }
    const modeled = new Set(teamAgg.map((t) => t.country));
    const unmodeledWinners = [...new Set([
      ...(bracket.r32 || []).map((m) => m.winner),
      ...(bracket.r16 || []).map((m) => m.winner),
      ...(bracket.qf || []).map((m) => m.winner),
      ...(bracket.sf || []).map((m) => m.winner),
      bracket.final?.winner,
    ].filter((c) => c && !modeled.has(c)))].sort();
    if (unmodeledWinners.length) {
      issues.push(
        `info: bracket has unmodeled winners using default score 31: ${unmodeledWinners.join(", ")}. Treat bracket path as illustrative until those nations get full squad models.`
      );
    }
  }

  const missingPath = path.join(DATA, "missing_player_report.json");
  let coverage = null;
  if (fs.existsSync(missingPath)) {
    const m = JSON.parse(fs.readFileSync(missingPath, "utf8"));
    coverage = {
      totals: m.totals,
      thinCountries: [],
    };
    for (const [country, v] of Object.entries(m.byCountry || {})) {
      const ratio = v.squadSize ? v.stillMissing / v.squadSize : 0;
      if (ratio > 0.15) {
        coverage.thinCountries.push({ country, ...v, missingRatio: Math.round(ratio * 1000) / 1000 });
        issues.push(
          `info: thin coverage for ${country} — ${v.stillMissing}/${v.squadSize} squad members still missing club data after both passes.`
        );
      }
    }
  } else {
    issues.push(`info: ${missingPath} not present; coverage check skipped.`);
  }

  let html = "";
  try {
    html = fs.readFileSync(HTML_PATH, "utf8");
  } catch {
    issues.push(`info: ${HTML_PATH} not present; content-drift checks skipped.`);
  }
  const faPath = path.join(DATA, "forecasting_algorithm.json");
  if (!fs.existsSync(faPath)) {
    issues.push(`Missing ${faPath} — run build_report.mjs.`);
  } else {
    try {
      const faDisk = JSON.parse(fs.readFileSync(faPath, "utf8"));
      if (!faDisk.buildProvenance || typeof faDisk.buildProvenance !== "object") {
        issues.push("forecasting_algorithm.json missing buildProvenance object");
      }
    } catch (e) {
      issues.push(`forecasting_algorithm.json parse error: ${e.message}`);
    }
  }
  const wikiCachePath = path.join(DATA, "wiki_player_cache.json");
  if (fs.existsSync(wikiCachePath)) {
    try {
      const wikiCache = JSON.parse(fs.readFileSync(wikiCachePath, "utf8"));
      const playersPath = path.join(DATA, "players_enriched.json");
      const modeledSlugs = fs.existsSync(playersPath)
        ? new Set(JSON.parse(fs.readFileSync(playersPath, "utf8")).map((p) => p.wikiSlug).filter(Boolean))
        : null;
      let splitRows = 0;
      let missingBlend = 0;
      let modeledMissingBlend = 0;
      for (const [slug, row] of Object.entries(wikiCache || {})) {
        if (!row || row.error || row.source !== "split_2025_26") continue;
        splitRows += 1;
        if (!Object.prototype.hasOwnProperty.call(row, "blendCal2026")) {
          missingBlend += 1;
          if (modeledSlugs?.has(slug)) modeledMissingBlend += 1;
        }
      }
      if (modeledMissingBlend > 0) {
        issues.push(
          `wiki_player_cache has ${modeledMissingBlend} modeled split_2025_26 rows without blendCal2026 — rebuild with SKIP_WIKI_CLUB_CACHE=1 or let stale rows refetch.`
        );
      } else if (missingBlend > 0) {
        issues.push(
          `info: wiki_player_cache has ${missingBlend}/${splitRows} unused split_2025_26 rows without blendCal2026; current modeled roster is clean.`
        );
      }
    } catch (e) {
      issues.push(`wiki_player_cache.json parse error: ${e.message}`);
    }
  } else {
    issues.push(`info: ${wikiCachePath} not present; stale split-cache check skipped.`);
  }
  if (html) {
    checkContentDrift(html, issues);
    if (!/"forecastingAlgorithm"\s*:/.test(html)) {
      issues.push("index.html seed JSON missing forecastingAlgorithm key.");
    }
    if (!html.includes("sec-forecast-algo") || !html.includes("renderForecastAlgorithm")) {
      issues.push("index.html missing forecasting algorithm section or renderer.");
    }
    if (!html.includes("sec-research-prov") || !html.includes("renderResearchProvenance")) {
      issues.push("index.html missing research provenance section or renderer.");
    }
    if (!html.includes("sec-score-breakdown") || !html.includes("initScoreBreakdownUI")) {
      issues.push("index.html missing score breakdown section or initializer.");
    }
    const seedM = html.match(/<script[^>]*id=["']seed["'][^>]*>([\s\S]*?)<\/script>/i);
    if (seedM) {
      try {
        const D = JSON.parse(seedM[1].trim());
        if (!Array.isArray(D.top5Explanations) || D.top5Explanations.length !== 5) {
          issues.push("index.html seed JSON must include top5Explanations length 5.");
        } else {
          for (const row of D.top5Explanations) {
            if (!Array.isArray(row.reasons) || row.reasons.length < 3) {
              issues.push(`top5Explanations for ${row.country || "unknown"} must include at least 3 reasons.`);
            }
            if (!row.scoreDefinitions?.blendFormula || !row.scoreDefinitions?.playerLatestFormScoreOutfield) {
              issues.push(`top5Explanations for ${row.country || "unknown"} missing scoreDefinitions formulas.`);
            }
            if (!row.rankContext?.squadFormTop26?.rank || !row.rankContext?.eliteTop11Form?.rank) {
              issues.push(`top5Explanations for ${row.country || "unknown"} missing player-performance rankContext.`);
            }
            if (!Array.isArray(row.topPlayerContributors) || row.topPlayerContributors.length < 3) {
              issues.push(`top5Explanations for ${row.country || "unknown"} missing topPlayerContributors.`);
            } else {
              for (const p of row.topPlayerContributors.slice(0, 3)) {
                if (!p.playerName || typeof p.score !== "number" || !p.scoreBreakdown?.formulaBranch) {
                  issues.push(`topPlayerContributors for ${row.country || "unknown"} missing player score breakdown fields.`);
                  break;
                }
              }
            }
            if (!row.dataQuality || !Array.isArray(row.dataQuality.notes) || row.dataQuality.notes.length < 1) {
              issues.push(`top5Explanations for ${row.country || "unknown"} missing dataQuality notes.`);
            }
            if (!Array.isArray(row.topDataContributions) || row.topDataContributions.length < 3) {
              issues.push(`top5Explanations for ${row.country || "unknown"} missing top data contributions.`);
            }
          }
        }
      } catch (e) {
        issues.push(`index.html seed JSON top5Explanations parse check failed: ${e.message}`);
      }
    }
  }

  const fatal = issues.filter((i) => !i.startsWith("info:"));
  const out = {
    ok: fatal.length === 0,
    top3,
    coverage,
    issues,
    generated: new Date().toISOString(),
  };
  fs.mkdirSync(DATA, { recursive: true });
  fs.writeFileSync(path.join(DATA, "review.json"), JSON.stringify(out, null, 2));
  console.log(JSON.stringify(out, null, 2));
  if (!out.ok) process.exit(1);
}

main();
