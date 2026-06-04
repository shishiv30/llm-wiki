/**
 * Parse Wikipedia club career data for non–EPL-matched players.
 * Order: (1) "Appearances and goals by club" wikitable — 2025–26, calendar 2025/2026,
 * Liga MX Apertura+Clausura, or most recent league row; (2) infobox Senior career last stint.
 * Optional Wikipedia search when the squad wikiSlug points at the wrong article.
 */
import fs from "fs";

export function stripTags(html) {
  return html
    .replace(/<sup\b[\s\S]*?<\/sup>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&nbsp;/gi, " ")
    .replace(/\s+/g, " ")
    .trim();
}

const SEASON_RE = /(\d{4})(?:[\u2013\u2014\-/](\d{2,4}))?/;

/**
 * Normalize Wikipedia season cells toward { startYear, isSplit }.
 * Handles 2025–26, 2025/26, 2025/2026, 25–26 (short), and plain calendar years.
 */
function parseSeasonStart(text) {
  if (!text) return { startYear: null, isSplit: false };
  const s = stripTags(String(text)).trim();

  // "2025/26", "2025/2026", "2025–26" (4-digit / 2-digit or 4-digit / 4-digit)
  let m = s.match(/\b(20\d{2})\s*[/\u2013\u2014-]\s*(20\d{2}|\d{2})\b/);
  if (m) {
    const y1 = parseInt(m[1], 10);
    const raw2 = m[2];
    const y2 = raw2.length <= 2 ? 2000 + parseInt(raw2, 10) : parseInt(raw2, 10);
    const isSplit = y2 > y1;
    return { startYear: y1, isSplit };
  }

  // Short "25–26" style (2000–2099 football seasons)
  m = s.match(/\b(\d{2})\s*[/\u2013\u2014-]\s*(\d{2})\b/);
  if (m) {
    const a = parseInt(m[1], 10);
    const b = parseInt(m[2], 10);
    if (a >= 18 && a <= 39 && b >= 18 && b <= 39 && (b === a + 1 || (a === 39 && b === 40))) {
      return { startYear: 2000 + a, isSplit: true };
    }
  }

  const m2 = s.match(SEASON_RE);
  if (!m2) return { startYear: null, isSplit: false };
  return { startYear: parseInt(m2[1], 10), isSplit: !!m2[2] };
}

/** Apertura / Clausura / standard season token */
function seasonMetaFromCell(text) {
  const st = stripTags(text);
  let m = st.match(/Apertura\s+(\d{4})/i);
  if (m)
    return {
      startYear: parseInt(m[1], 10),
      isSplit: false,
      seasonKind: "apertura",
      seasonText: st,
    };
  m = st.match(/Clausura\s+(\d{4})/i);
  if (m)
    return {
      startYear: parseInt(m[1], 10),
      isSplit: false,
      seasonKind: "clausura",
      seasonText: st,
    };
  const sm = parseSeasonStart(st);
  return {
    startYear: sm.startYear,
    isSplit: sm.isSplit,
    seasonKind: sm.isSplit ? "split" : sm.startYear ? "calendar" : "plain",
    seasonText: st,
  };
}

function pureInt(text) {
  const cleaned = String(text).replace(/[^\d]/g, "");
  if (!cleaned) return null;
  const n = parseInt(cleaned, 10);
  return Number.isFinite(n) ? n : null;
}

export function parseClubSeasonRows(tableHtml) {
  const stop = tableHtml.search(/Appearances and goals by national team|<table[^>]*infobox/i);
  const slice = stop > 0 ? tableHtml.slice(0, stop) : tableHtml;

  const rows = [];
  let lastDivision = null;

  const trMatches = [...slice.matchAll(/<tr[^>]*>([\s\S]*?)<\/tr>/gi)];
  for (const tr of trMatches) {
    const inner = tr[1];
    const tds = [...inner.matchAll(/<td[^>]*>([\s\S]*?)<\/td>/gi)].map((m) => m[1]);
    if (tds.length < 3) continue;

    let seasonIdx = -1;
    let seasonMeta = null;
    for (let i = 0; i < Math.min(3, tds.length); i++) {
      const meta = seasonMetaFromCell(tds[i]);
      if (meta.startYear && meta.startYear >= 1990 && meta.startYear <= 2030) {
        seasonIdx = i;
        seasonMeta = meta;
        break;
      }
    }
    if (seasonIdx < 0 || !seasonMeta?.startYear) continue;

    const after = tds.slice(seasonIdx + 1).map((c) => ({ raw: c, text: stripTags(c) }));
    if (after.length < 2) continue;

    let divisionText = null;
    let appsIdx = -1;
    for (let i = 0; i < after.length; i++) {
      if (/^\d+$/.test(after[i].text.replace(/\s/g, ""))) {
        appsIdx = i;
        break;
      }
      if (i === 0) divisionText = after[i].text;
    }
    if (appsIdx < 0 || appsIdx + 1 >= after.length) continue;

    const leagueApps = pureInt(after[appsIdx].text);
    let leagueGoals = pureInt(after[appsIdx + 1].text);
    if (leagueApps == null) continue;
    if (leagueGoals == null) leagueGoals = 0;

    let leagueAssists = null;
    if (appsIdx + 2 < after.length) {
      const a = pureInt(after[appsIdx + 2].text);
      if (a != null && a >= 0 && a <= 80) leagueAssists = a;
    }

    if (!divisionText) divisionText = lastDivision;
    if (divisionText) lastDivision = divisionText;

    let clubText = null;
    if (seasonIdx === 1) {
      clubText = stripTags(tds[0]) || null;
    }

    rows.push({
      seasonText: seasonMeta.seasonText,
      startYear: seasonMeta.startYear,
      isSplit: seasonMeta.isSplit,
      seasonKind: seasonMeta.seasonKind,
      divisionText,
      leagueApps,
      leagueGoals,
      leagueAssists,
      clubText,
    });
  }
  return rows;
}

/** Division text matches MLS / Liga MX / Brasileirão / J1 / K League / A-League (calendar-year tables). */
const CALENDAR_DIVISION_HINTS = [
  { re: /\bMLS\b|Major League Soccer/i, label: "MLS" },
  { re: /Liga MX|Liga\s+MX|Mexican\s+Primera|Primera\s+Divisi/i, label: "Liga MX" },
  { re: /Brasileir[aã]o|Campeonato Brasileiro|Série A/i, label: "Brasileirão" },
  { re: /\bJ1\b|J\.League\s*1|Japan\s+.*J1/i, label: "J1 League" },
  { re: /K\s*League\s*1|K\s*League\s*Classic/i, label: "K League 1" },
  { re: /A[- ]League\s*Men|A[- ]League\b(?!\s*N)/i, label: "A-League Men" },
];

export function calendarLeagueLabel(divisionText) {
  const d = divisionText || "";
  for (const { re, label } of CALENDAR_DIVISION_HINTS) {
    if (re.test(d)) return label;
  }
  return null;
}

function pickCalendarLeagueRows(rows) {
  const cal2025 = rows.filter((r) => r.seasonKind === "calendar" && r.startYear === 2025);
  const cal2026 = rows.filter((r) => r.seasonKind === "calendar" && r.startYear === 2026);
  const labels = new Set(
    [...cal2025, ...cal2026].map((r) => calendarLeagueLabel(r.divisionText)).filter(Boolean)
  );
  for (const lab of labels) {
    const r5 = cal2025.filter((r) => calendarLeagueLabel(r.divisionText) === lab).at(-1);
    const r6 = cal2026.filter((r) => calendarLeagueLabel(r.divisionText) === lab).at(-1);
    const apps = (r5?.leagueApps || 0) + (r6?.leagueApps || 0);
    const goals = (r5?.leagueGoals || 0) + (r6?.leagueGoals || 0);
    if (apps <= 0) continue;
    const sa5 = r5?.leagueAssists;
    const sa6 = r6?.leagueAssists;
    const seasonAssists =
      sa5 != null && sa6 != null ? sa5 + sa6 : sa5 != null ? sa5 : sa6 != null ? sa6 : null;
    const seasonLabel =
      r5 && r6 ? `${lab} 2025+2026` : r5 ? `${lab} 2025` : `${lab} 2026`;
    return {
      leagueApps: apps,
      leagueGoals: goals,
      seasonAssists,
      season: seasonLabel,
      leagueName: r6?.divisionText || r5?.divisionText || lab,
      source: "calendar_year_league",
    };
  }
  return null;
}

const CLUB_TABLE_MARKERS = [
  "Appearances and goals by club, season and competition",
  "Appearances and goals by club",
  "Appearances and goals for club",
  "Appearances and clean sheets by club, season and competition",
  "Appearances and clean sheets by club",
  "Clean sheets and goals by club, season and competition",
  "Clean sheets and goals by club",
];

function findClubTableSlice(html) {
  for (const m of CLUB_TABLE_MARKERS) {
    const i = html.indexOf(m);
    if (i === -1) continue;
    const slice = html.slice(i, i + 150000);
    if (parseClubSeasonRows(slice).length) return slice;
  }
  return null;
}

/** Prefer newest competition year, then split-season rows over plain calendar. */
function pickNewestRow(rows, minStartYear) {
  const pool = rows.filter((r) => r.startYear >= minStartYear);
  if (!pool.length) return null;
  const sorted = [...pool].sort((a, b) => {
    if (b.startYear !== a.startYear) return b.startYear - a.startYear;
    if (Boolean(b.isSplit) !== Boolean(a.isSplit)) return (b.isSplit ? 1 : 0) - (a.isSplit ? 1 : 0);
    return 0;
  });
  return sorted[0];
}

function pickFromTableRows(rows) {
  if (!rows.length) return null;

  const split202526 = rows.filter((r) => r.isSplit && r.startYear === 2025);
  if (split202526.length) {
    const r = split202526[split202526.length - 1];
    return {
      leagueApps: r.leagueApps,
      leagueGoals: r.leagueGoals,
      seasonAssists: r.leagueAssists ?? null,
      season: "2025-26",
      leagueName: r.divisionText || null,
      source: "split_2025_26",
    };
  }

  const split202425 = rows.filter((r) => r.isSplit && r.startYear === 2024);
  if (split202425.length) {
    const r = split202425[split202425.length - 1];
    return {
      leagueApps: r.leagueApps,
      leagueGoals: r.leagueGoals,
      seasonAssists: r.leagueAssists ?? null,
      season: "2024-25",
      leagueName: r.divisionText || null,
      source: "split_2024_25",
    };
  }

  const ap25 = rows.filter((r) => r.seasonKind === "apertura" && r.startYear === 2025);
  const cl26 = rows.filter((r) => r.seasonKind === "clausura" && r.startYear === 2026);
  if (ap25.length && cl26.length) {
    const a = ap25[ap25.length - 1];
    const c = cl26[cl26.length - 1];
    const sa =
      a.leagueAssists != null && c.leagueAssists != null
        ? a.leagueAssists + c.leagueAssists
        : null;
    return {
      leagueApps: a.leagueApps + c.leagueApps,
      leagueGoals: a.leagueGoals + c.leagueGoals,
      seasonAssists: sa,
      season: "Liga MX 2025–26 (Apertura+Clausura)",
      leagueName: a.divisionText || c.divisionText || null,
      source: "liga_mx_halves",
    };
  }
  if (ap25.length) {
    const a = ap25[ap25.length - 1];
    return {
      leagueApps: a.leagueApps,
      leagueGoals: a.leagueGoals,
      seasonAssists: a.leagueAssists ?? null,
      season: a.seasonText,
      leagueName: a.divisionText || null,
      source: "liga_mx_apertura_only",
    };
  }

  if (cl26.length && !ap25.length) {
    const c = cl26[cl26.length - 1];
    if (/liga\s*mx/i.test(c.divisionText || "")) {
      return {
        leagueApps: c.leagueApps,
        leagueGoals: c.leagueGoals,
        seasonAssists: c.leagueAssists ?? null,
        season: c.seasonText,
        leagueName: c.divisionText || null,
        source: "liga_mx_clausura_only",
      };
    }
  }

  const calendarLeaguePick = pickCalendarLeagueRows(rows);
  if (calendarLeaguePick) return calendarLeaguePick;

  const cal2025 = rows.filter((r) => r.seasonKind === "calendar" && r.startYear === 2025);
  const cal2026 = rows.filter((r) => r.seasonKind === "calendar" && r.startYear === 2026);
  if (cal2025.length || cal2026.length) {
    const apps =
      (cal2025.at(-1)?.leagueApps || 0) + (cal2026.at(-1)?.leagueApps || 0);
    const goals =
      (cal2025.at(-1)?.leagueGoals || 0) + (cal2026.at(-1)?.leagueGoals || 0);
    if (apps > 0) {
      const div = cal2026.at(-1)?.divisionText || cal2025.at(-1)?.divisionText || null;
      const seasonLabel =
        cal2025.length && cal2026.length ? "2025+2026" : cal2025.length ? "2025" : "2026";
      const sa5 = cal2025.at(-1)?.leagueAssists;
      const sa6 = cal2026.at(-1)?.leagueAssists;
      const seasonAssists =
        sa5 != null && sa6 != null ? sa5 + sa6 : sa5 != null ? sa5 : sa6 != null ? sa6 : null;
      return {
        leagueApps: apps,
        leagueGoals: goals,
        seasonAssists,
        season: seasonLabel,
        leagueName: div,
        source: "calendar_year",
      };
    }
  }

  let recent = pickNewestRow(rows, 2025);
  if (recent) {
    return {
      leagueApps: recent.leagueApps,
      leagueGoals: recent.leagueGoals,
      seasonAssists: recent.leagueAssists ?? null,
      season: recent.seasonText,
      leagueName: recent.divisionText || null,
      source: "most_recent_fallback",
    };
  }

  recent = pickNewestRow(rows, 2024);
  if (recent) {
    return {
      leagueApps: recent.leagueApps,
      leagueGoals: recent.leagueGoals,
      seasonAssists: recent.leagueAssists ?? null,
      season: recent.seasonText,
      leagueName: recent.divisionText || null,
      source: "most_recent_fallback",
    };
  }

  const sorted = [...rows].sort((a, b) => b.startYear - a.startYear);
  recent = sorted[0];
  if (recent) {
    return {
      leagueApps: recent.leagueApps,
      leagueGoals: recent.leagueGoals,
      seasonAssists: recent.leagueAssists ?? null,
      season: recent.seasonText,
      leagueName: recent.divisionText || null,
      source: "stale_wikipedia_last_row",
    };
  }

  return null;
}

/** Single calendar-year 2026 league row (for 0.65×split + 0.35×2026 blend when split 2025–26 exists). */
function pickCalendar2026LeagueRow(rows) {
  if (!rows.length) return null;
  const cal2026 = rows.filter((r) => r.seasonKind === "calendar" && r.startYear === 2026);
  if (!cal2026.length) return null;
  const r = cal2026[cal2026.length - 1];
  const apps = r.leagueApps;
  if (apps == null || apps <= 0) return null;
  return {
    leagueApps: apps,
    leagueGoals: r.leagueGoals ?? 0,
    seasonAssists: r.leagueAssists ?? null,
    season: r.seasonText || "2026",
    leagueName: r.divisionText || null,
    source: "calendar_2026",
  };
}

/**
 * Primary club-season pick (same as parseAllClubSources) plus optional calendar-2026
 * slice when the primary is split 2025–26 — used for elite 2026-weighted blending in build_report.
 * @returns {{ primary: object|null, blendCal2026: object|null }}
 */
export function parseClubDualFromHtml(html) {
  const slice = findClubTableSlice(html);
  if (!slice) {
    const primary = parseInfoboxSeniorLast(html);
    return { primary, blendCal2026: null };
  }
  const rows = parseClubSeasonRows(slice);
  const primary = pickFromTableRows(rows);
  let blendCal2026 = null;
  if (primary && primary.source === "split_2025_26") {
    blendCal2026 = pickCalendar2026LeagueRow(rows);
  }
  return { primary, blendCal2026 };
}

/**
 * Last Senior career row in infobox (cumulative apps at current club — weak proxy).
 */
export function parseInfoboxSeniorLast(html) {
  let idx = html.search(/>\s*Senior career\*?\s*</i);
  if (idx === -1) idx = html.search(/Senior career\*?/i);
  if (idx === -1) return null;
  const slice = html.slice(idx, idx + 35000);
  const end = slice.search(
    />\s*International career|<h2[^>]*id="International|<h2[^>]*>\s*International/i
  );
  const s = end > 0 ? slice.slice(0, end) : slice;
  const trs = [...s.matchAll(/<tr[^>]*>([\s\S]*?)<\/tr>/gi)];
  let last = null;
  for (const m of trs) {
    const inner = m[1];
    if (!/infobox-label/i.test(inner)) continue;
    const th = inner.match(/<th[^>]*>([\s\S]*?)<\/th>/i);
    if (!th) continue;
    const ytext = stripTags(th[1]);
    if (!/\d{4}/.test(ytext)) continue;
    const tds = [...inner.matchAll(/<td[^>]*>([\s\S]*?)<\/td>/gi)];
    if (tds.length < 3) continue;
    const team = stripTags(tds[0][1]);
    const apps = pureInt(stripTags(tds[1][1]));
    const goalsRaw = stripTags(tds[2][1]).replace(/[()]/g, "");
    const goals = pureInt(goalsRaw) ?? 0;
    if (apps != null && apps > 0 && team.length > 1) {
      last = { leagueApps: apps, leagueGoals: goals, leagueName: team, season: ytext };
    }
  }
  if (!last) return null;
  return {
    leagueApps: last.leagueApps,
    leagueGoals: last.leagueGoals,
    leagueName: last.leagueName,
    season: last.season,
    source: "infobox_senior_stint",
  };
}

/** Table aggregate, then infobox fallback. */
export function parseAllClubSources(html) {
  const { primary } = parseClubDualFromHtml(html);
  return primary;
}

/** @deprecated use parseAllClubSources */
export function parseClub202526FromHtml(html) {
  return parseAllClubSources(html);
}

/**
 * Best-effort height (meters) from infobox.
 * Accepts forms like "1.85 m" / "1.85 m (6 ft 1 in)" / "5 ft 11 in",
 * tolerating &#160;/&nbsp; non-breaking spaces in the markup.
 */
export function parseInfoboxHeight(html) {
  if (!html) return null;
  const meterMatch = html.match(
    /(?:Height|身高)\s*<\/(?:th|a|span)>[\s\S]{0,500}?(\d\.\d{1,2})(?:&nbsp;|&#160;|\s)*m\b/i
  );
  if (meterMatch) {
    const h = parseFloat(meterMatch[1]);
    if (Number.isFinite(h) && h >= 1.4 && h <= 2.25) {
      return Math.round(h * 100) / 100;
    }
  }
  const ftMatch = html.match(
    /(?:Height|身高)\s*<\/(?:th|a|span)>[\s\S]{0,500}?(\d)(?:&nbsp;|&#160;|\s)*ft(?:&nbsp;|&#160;|\s)*(\d{1,2})(?:&nbsp;|&#160;|\s)*in/i
  );
  if (ftMatch) {
    const ft = parseInt(ftMatch[1], 10);
    const inch = parseInt(ftMatch[2], 10);
    if (Number.isFinite(ft) && Number.isFinite(inch)) {
      const meters = ft * 0.3048 + inch * 0.0254;
      if (meters >= 1.4 && meters <= 2.25) return Math.round(meters * 100) / 100;
    }
  }
  return null;
}

/**
 * Best-effort preferred foot from the bio prose ("left" | "right" | "both" | null).
 * Scans before the Honours / Statistics sections (or the first ~300 KB) so descriptions
 * of foot preference that appear later in the lead/Career sections are still captured.
 */
export function parseLeadFoot(html) {
  if (!html) return null;
  const stopRe = /<h2\b[^>]*id="(?:Honou?rs|Honors|Career_statistics|Statistics|References)"/i;
  const stopIdx = html.search(stopRe);
  const head = html.slice(0, stopIdx > 0 ? stopIdx : Math.min(html.length, 300000));
  const text = head
    .replace(/<[^>]+>/g, " ")
    .replace(/&[#a-z0-9]+;/gi, " ")
    .replace(/\s+/g, " ");
  if (/\bambidextrous\b|\btwo[\s-]?footed\b|\bboth\s+feet\b/i.test(text)) return "both";
  const leftIdx = text.search(/\bleft[\s-]?foot(?:ed)?\b/i);
  const rightIdx = text.search(/\bright[\s-]?foot(?:ed)?\b/i);
  if (leftIdx === -1 && rightIdx === -1) return null;
  if (rightIdx === -1) return "left";
  if (leftIdx === -1) return "right";
  return leftIdx < rightIdx ? "left" : "right";
}

const HONOURS_DEFAULT = Object.freeze({
  ucl: 0,
  euro: 0,
  wc: 0,
  copa: 0,
  afc: 0,
  total: 0,
});

function honoursSection(html) {
  if (!html) return null;
  const headRe = /<h2\b[^>]*id="(Honou?rs|Honors)"[^>]*>|>\s*(?:Honou?rs|Honors)\s*<\/(?:h2|h3|span)/i;
  const idx = html.search(headRe);
  if (idx === -1) return null;
  const tail = html.slice(idx);
  const stop = tail.slice(400).search(/<h2\b/i);
  return stop > 0 ? tail.slice(0, 400 + stop) : tail.slice(0, 60000);
}

/**
 * Trophy index from the Honours section: walks the bullet list inside the
 * section and adds (year count) per <li> matching a major-tournament label.
 * Skips runner-up bullets unless winner/champion is also called out.
 */
export function parseHonoursCount(html) {
  const slice = honoursSection(html);
  if (!slice) return { ...HONOURS_DEFAULT };
  const items = [...slice.matchAll(/<li\b[^>]*>([\s\S]*?)<\/li>/gi)].map((m) => m[1]);
  let ucl = 0;
  let euro = 0;
  let wc = 0;
  let copa = 0;
  let afc = 0;
  for (const raw of items) {
    const text = raw
      .replace(/<[^>]+>/g, " ")
      .replace(/&[#a-z0-9]+;/gi, " ")
      .replace(/\s+/g, " ")
      .toLowerCase();
    const yrs = text.match(/\b(?:19|20)\d{2}\b/g) || [];
    if (!yrs.length) continue;
    const isRunner =
      /\brunner[s]?-?up\b|\bsecond\b|\bfinalist\b/i.test(text) &&
      !/\bwinner\b|\bchampion\b/i.test(text);
    if (isRunner) continue;
    if (/fifa\s+club\s+world\s+cup/i.test(text)) continue;
    if (/uefa\s+champions\s+league|european\s+cup\b/i.test(text)) {
      ucl += yrs.length;
      continue;
    }
    if (/uefa\s+european\s+championship|\beuro\s+\d{4}\b|\beuropean\s+championship\b/i.test(text)) {
      euro += yrs.length;
      continue;
    }
    if (/fifa\s+world\s+cup|\bworld\s+cup\b/i.test(text)) {
      wc += yrs.length;
      continue;
    }
    if (/copa\s+am[eé]rica/i.test(text)) {
      copa += yrs.length;
      continue;
    }
    if (/afc\s+asian\s+cup|asian\s+cup\b/i.test(text)) {
      afc += yrs.length;
      continue;
    }
  }
  const total = ucl + euro + wc + copa + afc;
  return { ucl, euro, wc, copa, afc, total };
}

/** Bundle the player-page extras parsed from a single Wikipedia HTML payload. */
export function parsePlayerExtras(html) {
  return {
    height: parseInfoboxHeight(html),
    foot: parseLeadFoot(html),
    honours: parseHonoursCount(html),
  };
}

export async function wikiSearchTitles(query, fetchText) {
  const u = new URL("https://en.wikipedia.org/w/api.php");
  u.searchParams.set("action", "query");
  u.searchParams.set("list", "search");
  u.searchParams.set("srsearch", query);
  u.searchParams.set("srlimit", "6");
  u.searchParams.set("format", "json");
  const txt = await fetchText(u.toString());
  const j = JSON.parse(txt);
  return (j.query?.search || []).map((s) => s.title).filter(Boolean);
}

export function wikiPageTitleFromSlug(wikiSlug) {
  try {
    const decoded = decodeURIComponent(wikiSlug.replace(/\+/g, "%20"));
    return decoded.replace(/ /g, "_");
  } catch {
    return wikiSlug;
  }
}

async function delay(ms) {
  await new Promise((r) => setTimeout(r, ms));
}

/**
 * @param {object} opts
 * @param {Array<object>} opts.playersEnriched
 * @param {(title: string) => Promise<object>} opts.fetchWikiHtml
 * @param {(url: string) => Promise<string>} [opts.fetchText] required for Wikipedia search fallback
 * @param {string} opts.cachePath
 * @param {(p:object)=>boolean} [opts.candidateFilter]
 * @param {number} [opts.maxFetches=500]
 * @param {number} [opts.delayMs=1000]
 * @param {boolean} [opts.retryErrors=true]
 * @param {boolean} [opts.skipCache=false] If true, ignore disk cache hits and refetch Wikipedia (55–2025–26 club stats).
 * @param {Set<string>} [opts.weakSources] When `refetchWeak` is true, cache rows whose `source` is in this set are refetched.
 * @param {boolean} [opts.refetchWeak=false] If true, ignore disk cache for rows whose cached `source` is in `weakSources`.
 * @param {boolean} [opts.allowStaleSplitCache=false] If true, permits legacy split_2025_26 cache rows that predate blendCal2026.
 */
export async function enrichPlayersWikiClub202526(opts) {
  const {
    playersEnriched,
    fetchWikiHtml,
    fetchText = null,
    cachePath,
    candidateFilter = (p) => !p.fplMatched,
    maxFetches = 500,
    delayMs = 1000,
    retryErrors = true,
    skipCache = false,
    weakSources = new Set(),
    refetchWeak = false,
    allowStaleSplitCache = false,
  } = opts;

  let cache = {};
  if (fs.existsSync(cachePath)) {
    try {
      cache = JSON.parse(fs.readFileSync(cachePath, "utf8"));
    } catch {
      cache = {};
    }
  }

  const candidates = playersEnriched.filter(candidateFilter);
  const seen = new Set();
  const queue = [];
  for (const p of candidates) {
    if (seen.has(p.wikiSlug)) continue;
    seen.add(p.wikiSlug);
    queue.push(p);
  }

  let fetches = 0;
  let cacheHits = 0;
  let refetchWeakBypassed = 0;
  let staleSplitCacheBypassed = 0;
  let budgetExhaustedSkips = 0;
  const searchBudget = () => Math.max(0, maxFetches - fetches);

  function attachExtrasToPlayer(p, extras) {
    // Only fill if the build's age-cache pass hasn't already populated these.
    if (p.wikiHeight == null && extras?.height != null) p.wikiHeight = extras.height;
    if (!p.wikiFoot && extras?.foot) p.wikiFoot = extras.foot;
    if (!p.wikiHonours || (p.wikiHonours.total || 0) === 0) {
      if (extras?.honours && (extras.honours.total || 0) > 0) {
        p.wikiHonours = { ...extras.honours };
      } else if (!p.wikiHonours) {
        p.wikiHonours = { ...HONOURS_DEFAULT };
      }
    }
  }

  function extrasFromCache(c) {
    return {
      height: c?.height ?? null,
      foot: c?.foot ?? null,
      honours: c?.honours ? { ...c.honours } : { ...HONOURS_DEFAULT },
    };
  }

  for (const p of queue) {
    const key = p.wikiSlug;
    const cached = cache[key];
    const weakBypass =
      refetchWeak &&
      weakSources.size > 0 &&
      cached &&
      cached.leagueApps != null &&
      cached.leagueGoals != null &&
      !cached.error &&
      weakSources.has(String(cached.source || ""));
    if (weakBypass) refetchWeakBypassed += 1;
    const staleSplitCache =
      !allowStaleSplitCache &&
      cached &&
      !cached.error &&
      cached.source === "split_2025_26" &&
      !Object.prototype.hasOwnProperty.call(cached, "blendCal2026");
    if (staleSplitCache) staleSplitCacheBypassed += 1;

    const cacheUsable =
      !skipCache &&
      cached &&
      cached.leagueApps != null &&
      cached.leagueGoals != null &&
      !cached.error &&
      !weakBypass &&
      !staleSplitCache;

    if (cacheUsable) {
      cacheHits += 1;
      p.wikiClub202526 = {
        leagueApps: cached.leagueApps,
        leagueGoals: cached.leagueGoals,
        season: cached.season || "2025-26",
        leagueName: cached.leagueName || null,
        source: cached.source || "cache",
        seasonAssists: cached.seasonAssists ?? null,
        resolvedTitle: cached.resolvedTitle || null,
        fromCache: true,
        blendCal2026: cached.blendCal2026 || null,
      };
      attachExtrasToPlayer(p, extrasFromCache(cached));
      continue;
    }

    const isErrorCache = cached && cached.error;
    if (isErrorCache && !retryErrors) {
      p.wikiClub202526 = null;
      attachExtrasToPlayer(p, extrasFromCache(cached));
      continue;
    }

    if (fetches >= maxFetches) {
      budgetExhaustedSkips += 1;
      p.wikiClub202526 = null;
      attachExtrasToPlayer(p, extrasFromCache(cached));
      continue;
    }

    const primaryTitle = wikiPageTitleFromSlug(p.wikiSlug);

    const tryWriteSuccess = (dual, resolvedTitle, extras) => {
      const parsed = dual.primary;
      cache[key] = {
        playerName: p.playerName,
        country: p.country,
        leagueApps: parsed.leagueApps,
        leagueGoals: parsed.leagueGoals,
        season: parsed.season,
        leagueName: parsed.leagueName,
        source: parsed.source,
        seasonAssists: parsed.seasonAssists ?? null,
        blendCal2026: dual.blendCal2026 || null,
        height: extras?.height ?? null,
        foot: extras?.foot ?? null,
        honours: extras?.honours ?? { ...HONOURS_DEFAULT },
        resolvedTitle: resolvedTitle || null,
        fetched: new Date().toISOString().slice(0, 10),
        error: null,
      };
      p.wikiClub202526 = {
        ...parsed,
        blendCal2026: dual.blendCal2026 || null,
        resolvedTitle: resolvedTitle || null,
        fromCache: false,
      };
      attachExtrasToPlayer(p, extras);
    };

    const tryWriteFailure = (errCode, detail, extras) => {
      cache[key] = {
        playerName: p.playerName,
        country: p.country,
        leagueApps: null,
        leagueGoals: null,
        height: extras?.height ?? null,
        foot: extras?.foot ?? null,
        honours: extras?.honours ?? { ...HONOURS_DEFAULT },
        fetched: new Date().toISOString().slice(0, 10),
        error: errCode,
        errorDetail: detail || null,
      };
      p.wikiClub202526 = null;
      attachExtrasToPlayer(p, extras);
    };

    try {
      fetches += 1;
      const j = await fetchWikiHtml(primaryTitle);
      const primaryHtml = j.parse?.text?.["*"] || "";
      let dual = parseClubDualFromHtml(primaryHtml);
      let activeHtml = primaryHtml;
      let resolvedTitle = null;

      if (!dual.primary && fetchText && searchBudget() >= 3) {
        const queries = [
          `${p.playerName} footballer ${p.country}`,
          `${p.playerName} ${p.club} footballer`,
          `${p.playerName} football`,
        ];
        for (const q of queries) {
          if (dual.primary || searchBudget() < 2) break;
          await delay(600 + Math.floor(Math.random() * 300));
          const titles = await wikiSearchTitles(q, fetchText);
          for (const t of titles) {
            if (searchBudget() < 1) break;
            const canon = t.replace(/ /g, "_");
            if (canon === primaryTitle) continue;
            fetches += 1;
            const j2 = await fetchWikiHtml(canon);
            await delay(delayMs + Math.floor(Math.random() * 350));
            const altHtml = j2.parse?.text?.["*"] || "";
            dual = parseClubDualFromHtml(altHtml);
            if (dual.primary) {
              resolvedTitle = t;
              activeHtml = altHtml;
              break;
            }
          }
        }
      }

      const extras = parsePlayerExtras(activeHtml);
      if (dual.primary) {
        tryWriteSuccess(dual, resolvedTitle, extras);
      } else {
        tryWriteFailure("no_recognized_2025_season_row", null, extras);
      }
    } catch (e) {
      const msg = String(e?.message || e);
      let parsedRecover = null;
      let resolvedRecover = null;
      let recoverHtml = "";
      if (
        fetchText &&
        (msg.includes("404") || msg.includes("Not found")) &&
        searchBudget() >= 4
      ) {
        try {
          await delay(700);
          const titles = await wikiSearchTitles(
            `${p.playerName} footballer ${p.country}`,
            fetchText
          );
          for (const t of titles) {
            if (searchBudget() < 1) break;
            const canon = t.replace(/ /g, "_");
            if (canon === primaryTitle) continue;
            fetches += 1;
            const j2 = await fetchWikiHtml(canon);
            await delay(delayMs + Math.floor(Math.random() * 350));
            const altHtml = j2.parse?.text?.["*"] || "";
            const dualRec = parseClubDualFromHtml(altHtml);
            if (dualRec.primary) {
              parsedRecover = dualRec;
              resolvedRecover = t;
              recoverHtml = altHtml;
              break;
            }
          }
        } catch {
          /* ignore */
        }
      }
      const extras = parsePlayerExtras(recoverHtml);
      if (parsedRecover) {
        tryWriteSuccess(parsedRecover, resolvedRecover, extras);
      } else {
        const errCode = msg.includes("404") ? "no_wikipedia_page" : "fetch_failed";
        tryWriteFailure(errCode, msg, extras);
      }
    }

    if (fetches % 20 === 0) {
      try {
        fs.writeFileSync(cachePath, JSON.stringify(cache, null, 2));
      } catch {}
    }

    await delay(delayMs + Math.floor(Math.random() * 400));
  }

  fs.writeFileSync(cachePath, JSON.stringify(cache, null, 2));

  return {
    stats: {
      candidates: queue.length,
      cacheHits,
      refetchWeakBypassed,
      staleSplitCacheBypassed,
      wikiHtmlFetches: fetches,
      budgetExhaustedSkips,
      skipCache,
      refetchWeak,
      allowStaleSplitCache,
    },
  };
}
