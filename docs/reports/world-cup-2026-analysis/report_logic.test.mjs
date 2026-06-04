#!/usr/bin/env node
import assert from "assert/strict";
import fs from "fs";
import os from "os";
import path from "path";
import { DATA_SCORE_WEIGHTS } from "./forecast_spec.mjs";
import { enrichPlayersWikiClub202526 } from "./wiki_club_snippet.mjs";

const CLUB_TABLE_HTML = `
<html><body>
<h2>Career statistics</h2>
<table class="wikitable">
<caption>Appearances and goals by club, season and competition</caption>
<tr><th>Season</th><th>Division</th><th>Apps</th><th>Goals</th><th>Assists</th></tr>
<tr><td>2025-26</td><td>Premier League</td><td>20</td><td>10</td><td>4</td></tr>
<tr><td>2026</td><td>Major League Soccer</td><td>6</td><td>3</td><td>2</td></tr>
</table>
</body></html>`;

async function testStaleSplitCacheRefetchesForCalendarBlend() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "wc-report-test-"));
  const cachePath = path.join(dir, "wiki_player_cache.json");
  fs.writeFileSync(
    cachePath,
    JSON.stringify(
      {
        Test_Player: {
          playerName: "Test Player",
          country: "Testland",
          leagueApps: 19,
          leagueGoals: 9,
          season: "2025-26",
          leagueName: "Premier League",
          source: "split_2025_26",
          seasonAssists: 3,
          error: null
        }
      },
      null,
      2
    )
  );

  const players = [
    {
      wikiSlug: "Test_Player",
      playerName: "Test Player",
      country: "Testland",
      club: "Test FC",
      fplMatched: false
    }
  ];
  let fetches = 0;
  await enrichPlayersWikiClub202526({
    playersEnriched: players,
    fetchWikiHtml: async () => {
      fetches += 1;
      return { parse: { text: { "*": CLUB_TABLE_HTML } } };
    },
    cachePath,
    maxFetches: 1,
    delayMs: 0
  });

  assert.equal(fetches, 1, "stale split_2025_26 cache row should be refetched");
  assert.equal(players[0].wikiClub202526.fromCache, false);
  assert.deepEqual(players[0].wikiClub202526.blendCal2026, {
    leagueApps: 6,
    leagueGoals: 3,
    leagueName: "Major League Soccer",
    season: "2026",
    source: "calendar_2026",
    seasonAssists: 2
  });
}

await testStaleSplitCacheRefetchesForCalendarBlend();

function testPlayerPerformanceWeightsAreModeratelyIncreased() {
  const weights = Object.fromEntries(DATA_SCORE_WEIGHTS.map((x) => [x.key, x.weight]));
  const sum = DATA_SCORE_WEIGHTS.reduce((s, x) => s + x.weight, 0);
  assert.ok(Math.abs(sum - 1) < 1e-9, "DATA_SCORE_WEIGHTS should sum to 1");
  assert.ok(
    weights.squadFormTop26 > 0.22,
    "squadFormTop26 should be moderately increased from the previous 0.22 baseline"
  );
  assert.ok(
    weights.eliteTop11Form > 0.06,
    "eliteTop11Form should be moderately increased from the previous 0.06 baseline"
  );
  assert.ok(
    weights.squadFormTop26 + weights.eliteTop11Form >= 0.38,
    "player-performance axes should carry at least 38% of dataScore"
  );
}

testPlayerPerformanceWeightsAreModeratelyIncreased();

function extractSeedJsonFromHtml(html) {
  const m = html.match(/<script[^>]*id=["']seed["'][^>]*>([\s\S]*?)<\/script>/i);
  assert.ok(m, "index.html should include embedded seed JSON");
  return JSON.parse(m[1].trim());
}

function testReportEmbedsTopFiveExplanations() {
  const html = fs.readFileSync(new URL("./index.html", import.meta.url), "utf8");
  const seed = extractSeedJsonFromHtml(html);
  assert.equal(seed.top5Explanations?.length, 5, "seed should include five top-5 explanation rows");
  for (const row of seed.top5Explanations) {
    assert.equal(typeof row.country, "string");
    assert.equal(typeof row.rank, "number");
    assert.ok(row.blendedScore > 0);
    assert.ok(row.reasons?.length >= 3, `${row.country} should have at least three ranking reasons`);
    assert.ok(row.scoreDefinitions?.blendFormula, `${row.country} should include blend formula detail`);
    assert.ok(row.scoreDefinitions?.playerLatestFormScoreOutfield, `${row.country} should include player score formula detail`);
    assert.ok(row.scoreDefinitions.blendFormula.zh?.includes("综合分"), `${row.country} should include detailed Chinese blend definition`);
    assert.ok(row.scoreDefinitions.dataScoreFormula.zh?.includes("归一化"), `${row.country} should include detailed Chinese data score definition`);
    assert.ok(row.scoreDefinitions.playerLatestFormScoreOutfield.zh?.includes("非门将"), `${row.country} should include detailed Chinese outfield formula definition`);
    assert.ok(row.scoreDefinitions.playerLatestFormScoreGk.zh?.includes("门将"), `${row.country} should include detailed Chinese goalkeeper formula definition`);
    assert.ok(row.scoreDefinitions.ageWeight.zh?.includes("年龄权重"), `${row.country} should include detailed Chinese age-weight definition`);
    assert.ok(row.rankContext?.squadFormTop26?.rank >= 1, `${row.country} should include squad-form rank context`);
    assert.ok(row.rankContext?.eliteTop11Form?.rank >= 1, `${row.country} should include elite-form rank context`);
    assert.ok(row.dataQuality?.notes?.length >= 1, `${row.country} should include data-quality notes`);
    assert.ok(row.goalkeeperDetails?.teamGkComposite >= 0, `${row.country} should include team GK composite detail`);
    assert.ok(row.goalkeeperDetails?.rankContext?.gkComposite?.rank >= 1, `${row.country} should include GK composite rank context`);
    assert.ok(row.goalkeeperDetails?.notes?.length >= 1, `${row.country} should include GK source/quality notes`);
    assert.ok(row.goalkeeperDetails?.keepers?.length >= 1, `${row.country} should include goalkeeper rows`);
    for (const gk of row.goalkeeperDetails.keepers) {
      assert.equal(gk.pos, "GK", `${gk.playerName} should be identified as a goalkeeper`);
      assert.equal(typeof gk.playerName, "string");
      assert.ok(typeof gk.score === "number");
      assert.ok(gk.scoreBreakdown?.formulaBranch?.startsWith("gk"), `${gk.playerName} should use GK score branch`);
      assert.ok(gk.recentDefenseSignal?.sourceNote, `${gk.playerName} should explain recent save/defense signal`);
    }
    assert.ok(row.topPlayerContributors?.length >= 3, `${row.country} should include top player contributors`);
    for (const p of row.topPlayerContributors.slice(0, 3)) {
      assert.equal(typeof p.playerName, "string");
      assert.ok(typeof p.score === "number");
      assert.ok(p.scoreBreakdown?.formulaBranch, `${p.playerName} should include score breakdown`);
    }
    for (const c of row.topDataContributions.slice(0, 3)) {
      assert.equal(typeof c.raw, "number");
      assert.equal(typeof c.normalized0to100, "number");
      assert.equal(typeof c.weight, "number");
      assert.equal(typeof c.contribution, "number");
    }
  }
}

function testTopFiveReasonLayoutMarkup() {
  const template = fs.readFileSync(new URL("./report_template.html", import.meta.url), "utf8");
  assert.match(
    template,
    /id="top5-reasons"\s+class="cards top5-reason-cards"/,
    "top-5 reasons should use the single-column card layout class"
  );
  assert.match(
    template,
    /\.top5-reason-cards\s*\{[\s\S]*grid-template-columns:\s*1fr/,
    "top-5 reason cards should render as a single column"
  );
  assert.match(
    template,
    /\.table-scroll\s*\{[\s\S]*overflow-x:\s*auto/,
    "wide top-5 tables should have a horizontal scroll wrapper"
  );
  assert.ok(
    (template.match(/<div class="table-scroll"><table>/g) || []).length >= 2,
    "top-5 data and player tables should be wrapped in horizontal scroll containers"
  );
  assert.match(
    template,
    /goalkeeperDetails|gkRows|gkNotes/,
    "top-5 reasons should render a dedicated goalkeeper detail section"
  );
}

testReportEmbedsTopFiveExplanations();
testTopFiveReasonLayoutMarkup();
console.log("report_logic.test.mjs: ok");
