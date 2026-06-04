/**
 * 2026 WC bracket simulation from inferred groups + blended scores.
 * W-code tree matches wiki/interests/soccer/data/tournaments/world-cup-2026.md
 */

/** Inferred from fixture clustering (same as report) */
export const GROUPS = {
  A: ["Mexico", "South Africa", "South Korea", "Czech Republic"],
  B: ["Canada", "Bosnia and Herzegovina", "Qatar", "Switzerland"],
  C: ["USA", "Paraguay", "Australia", "Turkey"],
  D: ["Brazil", "Morocco", "Haiti", "Scotland"],
  E: ["Germany", "Curaçao", "Ivory Coast", "Ecuador"],
  F: ["Netherlands", "Japan", "Sweden", "Tunisia"],
  G: ["Belgium", "Egypt", "Iran", "New Zealand"],
  H: ["Spain", "Cape Verde", "Saudi Arabia", "Uruguay"],
  I: ["Argentina", "Algeria", "Austria", "Jordan"],
  J: ["France", "Senegal", "Iraq", "Norway"],
  K: ["England", "Croatia", "Ghana", "Panama"],
  L: ["Portugal", "DR Congo", "Uzbekistan", "Colombia"],
};

const DEFAULT_SCORE = 31;

export function getBlended(teamAgg, country) {
  const t = teamAgg.find((x) => x.country === country);
  if (t) return t.blendedScore;
  const aliases = {
    "Ivory Coast": "Ivory Coast",
    "United States": "USA",
    "DR Congo": "DR Congo",
  };
  if (aliases[country]) {
    const t2 = teamAgg.find((x) => x.country === aliases[country]);
    if (t2) return t2.blendedScore;
  }
  return DEFAULT_SCORE;
}

function rankGroup(teamAgg, letter) {
  const teams = GROUPS[letter];
  return [...teams].sort((a, b) => getBlended(teamAgg, b) - getBlended(teamAgg, a));
}

function pickThird(teamAgg, poolStr, placements, usedThirds) {
  const letters = poolStr.split("/");
  const cands = letters.map((L) => placements[L].third);
  const sorted = [...new Set(cands)].sort(
    (a, b) => getBlended(teamAgg, b) - getBlended(teamAgg, a)
  );
  for (const c of sorted) {
    if (!usedThirds.has(c)) {
      usedThirds.add(c);
      return c;
    }
  }
  return sorted[0] || "Unknown";
}

function pick(teamAgg, a, b) {
  const sa = getBlended(teamAgg, a);
  const sb = getBlended(teamAgg, b);
  return sa >= sb ? a : b;
}

/**
 * @param {Array<{country:string, blendedScore:number}>} teamAgg sorted or unsorted
 */
export function simulateBracket(teamAgg) {
  const placements = {};
  for (const L of Object.keys(GROUPS)) {
    const r = rankGroup(teamAgg, L);
    placements[L] = { first: r[0], second: r[1], third: r[2], fourth: r[3] };
  }

  const usedThirds = new Set();

  const r32 = [
    { id: 73, label: "2A vs 2B", home: placements.A.second, away: placements.B.second },
    { id: 74, label: "1C vs 2F", home: placements.C.first, away: placements.F.second },
    {
      id: 75,
      label: "1E vs 3(A/B/C/D/F)",
      home: placements.E.first,
      away: pickThird(teamAgg, "A/B/C/D/F", placements, usedThirds),
    },
    { id: 76, label: "1F vs 2C", home: placements.F.first, away: placements.C.second },
    {
      id: 77,
      label: "1A vs 3(C/E/F/H/I)",
      home: placements.A.first,
      away: pickThird(teamAgg, "C/E/F/H/I", placements, usedThirds),
    },
    {
      id: 78,
      label: "1I vs 3(C/D/F/G/H)",
      home: placements.I.first,
      away: pickThird(teamAgg, "C/D/F/G/H", placements, usedThirds),
    },
    { id: 79, label: "2E vs 2I", home: placements.E.second, away: placements.I.second },
    {
      id: 80,
      label: "1D vs 3(B/E/F/I/J)",
      home: placements.D.first,
      away: pickThird(teamAgg, "B/E/F/I/J", placements, usedThirds),
    },
    {
      id: 81,
      label: "1G vs 3(A/E/H/I/J)",
      home: placements.G.first,
      away: pickThird(teamAgg, "A/E/H/I/J", placements, usedThirds),
    },
    {
      id: 82,
      label: "1L vs 3(E/H/I/J/K)",
      home: placements.L.first,
      away: pickThird(teamAgg, "E/H/I/J/K", placements, usedThirds),
    },
    {
      id: 83,
      label: "1B vs 3(E/F/G/I/J)",
      home: placements.B.first,
      away: pickThird(teamAgg, "E/F/G/I/J", placements, usedThirds),
    },
    { id: 84, label: "1H vs 2J", home: placements.H.first, away: placements.J.second },
    { id: 85, label: "2K vs 2L", home: placements.K.second, away: placements.L.second },
    { id: 86, label: "1J vs 2H", home: placements.J.first, away: placements.H.second },
    {
      id: 87,
      label: "1K vs 3(D/E/I/J/L)",
      home: placements.K.first,
      away: pickThird(teamAgg, "D/E/I/J/L", placements, usedThirds),
    },
    { id: 88, label: "2D vs 2G", home: placements.D.second, away: placements.G.second },
  ];

  for (const m of r32) {
    m.winner = pick(teamAgg, m.home, m.away);
  }

  const w = {};
  for (const m of r32) w[m.id] = m.winner;

  const r16 = [
    { code: "W73 vs W75", left: w[73], right: w[75] },
    { code: "W74 vs W77", left: w[74], right: w[77] },
    { code: "W76 vs W78", left: w[76], right: w[78] },
    { code: "W79 vs W80", left: w[79], right: w[80] },
    { code: "W81 vs W82", left: w[81], right: w[82] },
    { code: "W83 vs W84", left: w[83], right: w[84] },
    { code: "W85 vs W87", left: w[85], right: w[87] },
    { code: "W86 vs W88", left: w[86], right: w[88] },
  ];
  for (const m of r16) {
    m.winner = pick(teamAgg, m.left, m.right);
  }

  const w89 = r16[0].winner;
  const w90 = r16[1].winner;
  const w91 = r16[2].winner;
  const w92 = r16[3].winner;
  const w93 = r16[4].winner;
  const w94 = r16[5].winner;
  const w95 = r16[6].winner;
  const w96 = r16[7].winner;

  const qf = [
    { code: "W89 vs W90", left: w89, right: w90, winner: pick(teamAgg, w89, w90) },
    { code: "W93 vs W94", left: w93, right: w94, winner: pick(teamAgg, w93, w94) },
    { code: "W91 vs W92", left: w91, right: w92, winner: pick(teamAgg, w91, w92) },
    { code: "W95 vs W96", left: w95, right: w96, winner: pick(teamAgg, w95, w96) },
  ];

  const w97 = qf[0].winner;
  const w98 = qf[1].winner;
  const w99 = qf[2].winner;
  const w100 = qf[3].winner;

  const sf = [
    { code: "W97 vs W98", left: w97, right: w98, winner: pick(teamAgg, w97, w98) },
    { code: "W99 vs W100", left: w99, right: w100, winner: pick(teamAgg, w99, w100) },
  ];

  const w101 = sf[0].winner;
  const w102 = sf[1].winner;
  const final = {
    code: "W101 vs W102",
    left: w101,
    right: w102,
    winner: pick(teamAgg, w101, w102),
  };

  const qfSet = new Set(qf.map((x) => x.winner));
  const top3 = [...teamAgg]
    .sort((a, b) => b.blendedScore - a.blendedScore)
    .slice(0, 3)
    .map((t) => t.country);
  const top3InQf = top3.filter((c) => qfSet.has(c));

  const collisionNotes = [];
  const top3Set = new Set(top3);
  for (const m of r16) {
    if (top3Set.has(m.left) && top3Set.has(m.right)) {
      collisionNotes.push(
        `Blended top 3 includes both ${m.left} and ${m.right}; they meet in R16 (${m.code}). Only one can reach the quarter-finals in this simulation.`
      );
    }
  }

  return {
    placements,
    r32,
    r16,
    qf,
    sf,
    final,
    top3InQuarterFinals: [...top3InQf],
    collisionNotes,
  };
}
