/**
 * Build-time Chinese strings + country map.
 * Keep COUNTRY_ZH in sync with report_template.html `COUNTRY_ZH` for consistent labels.
 */

/** @type {Record<string, string>} */
export const COUNTRY_ZH = {
  Argentina: "阿根廷",
  Brazil: "巴西",
  Spain: "西班牙",
  France: "法国",
  England: "英格兰",
  Portugal: "葡萄牙",
  Germany: "德国",
  Netherlands: "荷兰",
  Norway: "挪威",
  Belgium: "比利时",
  Croatia: "克罗地亚",
  Morocco: "摩洛哥",
  USA: "美国",
  Mexico: "墨西哥",
  Japan: "日本",
  Uruguay: "乌拉圭",
  Switzerland: "瑞士",
};

/** Long model copy embedded in seed JSON (ZH). EN strings stay in build_report.mjs. */
export const MODEL_NOTES_ZH = {
  blend:
    "综合分 = (4/9)×近期状态分 + (5/9)×数据分。近期状态<strong>仅</strong>含 2022 世界杯、欧洲杯 2024、欧国联 2024-25（无 2018 世界杯、无 2022–23 欧国联）。数据分含 <strong>Top26</strong> 与 <strong>Top11 精英形态</strong>；球员俱乐部计数在 wiki 上同时有 2025-26 分拆行与自然年 2026 联赛行时按 <strong>0.65/0.35</strong> 混合入 <code>clubLayer</code>。足协欧冠计数为结构尾项；<code>uclKnockoutRoster2526/2425</code> 为对照。可选 <code>data/player_club_overrides.json</code>；<code>REQUIRE_CLUB_LAYER=1</code> 要求全员有俱乐部层。历史 UEFA 决赛表<strong>不计入</strong> dataScore。",
  wikiClub:
    "统一俱乐部层以 Wikipedia 为主：优先 2025-26 分拆行；若与<strong>自然年 2026</strong>联赛行并存则按 0.65/0.35 混合；墨超双半程/自然年/信息框兜底等。弱来源行在入模前按 0.5 缩放。可选 <code>player_club_overrides.json</code> 手工补行。每名球员另附 Wikipedia 身高、惯用脚及 Honours（用于 valueProxy）。",
  valueProxy:
    "非门将：valueProxy = ((俱乐部进球 + 0.7×俱乐部助攻) + 0.06×俱乐部出场 + 1.5×荣誉总数) × 年龄权重 + 0.4×国家队进球。门将：(0.12×俱乐部出场 + 1.5×荣誉总数) × 年龄权重 + 0.4×国家队进球（同一 wiki 俱乐部层）。",
  dataScoreOverlap:
    "每名球员的 playerLatestFormScore 已把国家队产出与混合后的 clubLayer 俱乐部数据合在一起；dataScore 仍单独加权 intlGoals、intlCapsPerSlot、clubGoals、clubAppsPerSlot、clubGoalsPerApp、defWork 等国别轴——属<strong>有意重复</strong>，以便在 Top26/Top11 形态之外再强调厚度与效率。eliteTop11Form 与 squadFormTop26 高度相关（同一分数、Top11 为 Top26 子集）。teamAgg 中 wikiLeagueGoals/Apps 与 clubLeague* 一致（入模用的混合俱乐部合计），不是仅 wiki 主行未混合的合计。",
  topPlayersTable:
    "跨国 Top 100 表与柱状图：<strong>展示分</strong>=<code>playerLatestFormScore + 0.28×valueProxy + starAnchorTableBonus(姓名)</code>，starAnchorTableBonus 为 <code>star_anchors.mjs</code> 中 STAR_ANCHORS 的 <code>(51−共识排名)×0.11</code>（折叠姓名匹配）。凡名单命中且在建模阵容中者<strong>保证入表</strong>；其余名额按展示分从高补足。<strong>不进入</strong> squadFormTop26、eliteTop11Form、dataScore 或 blendedScore。界面：<strong>模型分</strong>、<strong>表分</strong>。",
};

function formatCountryList(names, lang) {
  if (lang === "zh") return names.map((n) => COUNTRY_ZH[n] || n).join("、");
  return names.join(", ");
}

/**
 * @param {object} opts
 * @param {string[]} opts.collisionNotes
 * @param {string[]} opts.top3Countries
 * @param {string[]} opts.top3InQf
 */
export function buildBracketNotesBilingual({ collisionNotes, top3Countries, top3InQf }) {
  const en = [...collisionNotes];
  const zh = collisionNotes.map((note) => translateCollisionNoteToZh(note));

  const enSim = `Simulated path: at every knockout tie the higher blended score advances. Of blended top 3 (${formatCountryList(top3Countries, "en")}), these reached the quarter-finals: ${top3InQf.length ? formatCountryList(top3InQf, "en") : "none"}.`;
  const zhSim = `模拟说明：每场淘汰赛由更高综合分晋级。综合分前三（${formatCountryList(top3Countries, "zh")}）中，晋级八强的是：${top3InQf.length ? formatCountryList(top3InQf, "zh") : "无"}。`;
  en.push(enSim);
  zh.push(zhSim);
  return { en, zh };
}

/**
 * @param {string} note
 */
function translateCollisionNoteToZh(note) {
  const m = note.match(
    /^Blended top 3 includes both (.+?) and (.+?); they meet in R16 \((.+?)\)\. Only one can reach the quarter-finals in this simulation\.$/
  );
  if (m) {
    const left = m[1].trim();
    const right = m[2].trim();
    const code = m[3].trim();
    return `综合分前三同时包含${COUNTRY_ZH[left] || left}与${COUNTRY_ZH[right] || right}；两队在 16 强（${code}）相遇。本模拟中仅一队能进入八强。`;
  }
  return note;
}
