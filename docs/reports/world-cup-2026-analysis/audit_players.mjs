#!/usr/bin/env node
/**
 * Squad row audit: verify pos / club / wikiSlug / playerName on each enriched player;
 * optionally fetch Wikipedia infobox Position(s) to patch gaps.
 *
 * CLI: node audit_players.mjs [--apply]
 *   --apply  writes patched rows back to data/players_enriched.json (run after a build
 *            or only when you intentionally want to persist infobox fixes; the next
 *            build overwrites from live Wikipedia squads unless build merges patches).
 *
 * build_report.mjs imports auditSquadRowsInPlace for in-memory patches before enrichment.
 */
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = path.join(__dirname, "data");

function stripTags(html) {
  return String(html || "")
    .replace(/<sup\b[\s\S]*?<\/sup>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&nbsp;/gi, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function squadRowIssues(p) {
  const issues = [];
  const slug = (p.wikiSlug || "").trim();
  const name = (p.playerName || "").trim();
  const club = (p.club || "").trim();
  const pos = (p.pos || "").trim();
  if (!slug) issues.push("empty_wikiSlug");
  if (!name) issues.push("empty_playerName");
  if (!club) issues.push("empty_club");
  if (!pos || pos === "—" || pos === "-") issues.push("empty_or_placeholder_pos");
  return issues;
}

/**
 * Best-effort Position(s) from football biography infobox.
 */
export function parseInfoboxPosition(html) {
  if (!html) return null;
  const infoboxIdx = html.search(/class="[^"]*infobox[^"]*vcard/i);
  const slice = infoboxIdx >= 0 ? html.slice(infoboxIdx, infoboxIdx + 120000) : html.slice(0, 150000);
  const trs = [...slice.matchAll(/<tr[^>]*>([\s\S]*?)<\/tr>/gi)];
  for (const m of trs) {
    const inner = m[1];
    if (!/infobox-label/i.test(inner) && !/<th[^>]*>/i.test(inner)) continue;
    const th = inner.match(/<th[^>]*>([\s\S]*?)<\/th>/i);
    if (!th) continue;
    const label = stripTags(th[1]).toLowerCase();
    if (!label.includes("position")) continue;
    const tds = [...inner.matchAll(/<td[^>]*>([\s\S]*?)<\/td>/gi)];
    if (!tds.length) continue;
    const raw = stripTags(tds[0][1]);
    if (!raw || raw.length > 80) continue;
    const posMatch = raw.match(/\b(GK|Goalkeeper|DF|Defender|MF|Midfielder|FW|Forward|ST|Striker|Winger)\b/i);
    if (posMatch) {
      const g = posMatch[1].toLowerCase();
      if (g.includes("goal")) return "GK";
      if (g.startsWith("df") || g.includes("defend")) return "DEF";
      if (g.startsWith("mf") || g.includes("midfield")) return "MID";
      if (g.startsWith("fw") || g.includes("forward") || g.includes("strik") || g.includes("winger"))
        return "FWD";
    }
    if (/\bGK\b/i.test(raw)) return "GK";
    if (/\bDF\b|\bCB\b|\bLB\b|\bRB\b/i.test(raw)) return "DEF";
    if (/\bMF\b|\bCM\b|\bDM\b|\bAM\b/i.test(raw)) return "MID";
    if (/\bFW\b|\bST\b|\bCF\b/i.test(raw)) return "FWD";
    return raw.slice(0, 24).trim() || null;
  }
  return null;
}

async function fetchText(url, retries = 4) {
  for (let i = 0; i < retries; i++) {
    const r = await fetch(url, {
      headers: {
        "User-Agent":
          "llm-wiki-audit/1.0 (https://github.com/conjeezou/llm-wiki; Wikipedia API; polite crawl)",
        "Api-User-Agent": "llm-wiki-audit/1.0",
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

function titleFromSlug(wikiSlug) {
  try {
    return decodeURIComponent(String(wikiSlug).replace(/\+/g, "%20")).replace(/ /g, "_");
  } catch {
    return String(wikiSlug).replace(/ /g, "_");
  }
}

/**
 * @param {object[]} players — same shape as players_enriched.json rows
 * @param {{ fetchWikiHtml?: (t:string)=>Promise<object>, delayMs?: number }} [opts]
 * @returns {Promise<{ untouched: object[], patched: object[], fetchFailed: object[] }>}
 */
export async function auditSquadRowsInPlace(players, opts = {}) {
  const fetchFn = opts.fetchWikiHtml || fetchWikiHtml;
  const delayMs = typeof opts.delayMs === "number" ? opts.delayMs : 550;
  const untouched = [];
  const patched = [];
  const unresolved = [];
  const fetchFailed = [];

  for (const p of players) {
    const issues = squadRowIssues(p);
    if (!issues.length) {
      untouched.push({ wikiSlug: p.wikiSlug, playerName: p.playerName });
      continue;
    }
    try {
      const j = await fetchFn(titleFromSlug(p.wikiSlug));
      const html = j?.parse?.text?.["*"] || "";
      const pos = parseInfoboxPosition(html);
      const entry = {
        wikiSlug: p.wikiSlug,
        playerName: p.playerName,
        issuesBefore: issues,
        posFromInfobox: pos,
      };
      if (pos) {
        p.pos = pos;
        entry.patchedFields = ["pos"];
        patched.push(entry);
      } else {
        unresolved.push(entry);
      }
    } catch (e) {
      fetchFailed.push({
        wikiSlug: p.wikiSlug,
        playerName: p.playerName,
        issues,
        error: String(e?.message || e),
      });
    }
    await new Promise((r) => setTimeout(r, delayMs + Math.floor(Math.random() * 200)));
  }

  return { untouched, patched, unresolved, fetchFailed };
}

async function main() {
  const apply = process.argv.includes("--apply");
  const enrichedPath = path.join(DATA_DIR, "players_enriched.json");
  if (!fs.existsSync(enrichedPath)) {
    console.error("Missing", enrichedPath, "— run build_report.mjs first.");
    process.exit(1);
  }
  const players = JSON.parse(fs.readFileSync(enrichedPath, "utf8"));
  if (!Array.isArray(players)) {
    console.error("players_enriched.json must be a JSON array.");
    process.exit(1);
  }

  const { untouched, patched, unresolved, fetchFailed } = await auditSquadRowsInPlace(players);
  const out = {
    generated: new Date().toISOString(),
    totals: {
      players: players.length,
      untouched: untouched.length,
      patched: patched.length,
      unresolved: unresolved.length,
      fetchFailed: fetchFailed.length,
    },
    untouched,
    patched,
    unresolved,
    fetchFailed,
  };
  fs.writeFileSync(path.join(DATA_DIR, "squad_row_audit.json"), JSON.stringify(out, null, 2));
  console.log("Wrote data/squad_row_audit.json", out.totals);
  if (apply) {
    fs.writeFileSync(enrichedPath, JSON.stringify(players, null, 2));
    console.log("Applied patches to", enrichedPath);
  }
}

const isMain = process.argv[1]?.endsWith("audit_players.mjs");
if (isMain) {
  main().catch((e) => {
    console.error(e);
    process.exit(1);
  });
}
