/**
 * Map national-team roster "club" strings (Wikipedia squad tables) to UCL knockout-phase
 * club titles parsed from English Wikipedia Sports series templates — player→nation signal
 * (distinct from federation-level UCL nation counts).
 */

/** @param {string} s */
export function normalizeClubForMatch(s) {
  let t = String(s || "")
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "");
  t = t.replace(/ø/g, "o").replace(/æ/g, "ae").replace(/ß/g, "ss");
  t = t.replace(/['']/g, "").replace(/\([^)]*\)/g, " ");
  t = t.replace(/[^\w\s]/g, " ");
  t = t.replace(/\b(fc|cf|afc|sc|ac|if|fk|sv|ud|cd|sd|rc|vfl|bsc|ssc|the)\b/gi, " ");
  t = t.replace(/\s+/g, " ").trim();
  return t;
}

/** Wikipedia `[[Page|Display]]` first segment, e.g. `Manchester City F.C.` */
export function expandWikiTitleVariants(title) {
  const raw = String(title || "")
    .replace(/_/g, " ")
    .trim();
  if (!raw) return [];
  const v = new Set();
  v.add(normalizeClubForMatch(raw));
  const noFc = raw
    .replace(/\s+F\.?\s*C\.?\s*$/i, "")
    .replace(/\s+C\.?\s*F\.?\s*$/i, "")
    .replace(/\s+A\.?\s*C\.?\s*$/i, "")
    .trim();
  if (noFc !== raw) v.add(normalizeClubForMatch(noFc));
  const parts = noFc.split(/\s+/).filter((w) => w.length > 2);
  if (parts.length >= 2) {
    const tail2 = `${parts[parts.length - 2]} ${parts[parts.length - 1]}`;
    v.add(normalizeClubForMatch(tail2));
  }
  if (parts.length) v.add(normalizeClubForMatch(parts[parts.length - 1]));
  return [...v].filter((x) => x.length >= 3);
}

/** @param {string[]} wikiTitles */
export function buildUclKnockoutClubMatchSet(wikiTitles) {
  const set = new Set();
  for (const t of wikiTitles || []) {
    for (const x of expandWikiTitleVariants(t)) {
      if (x.length >= 4) set.add(x);
    }
  }
  return set;
}

/**
 * @param {string} clubDisplay — squad table club cell (plain text)
 * @param {Set<string>} matchSet — from buildUclKnockoutClubMatchSet
 */
export function rosterPlayerInUclKnockoutSet(clubDisplay, matchSet) {
  if (!matchSet || matchSet.size === 0) return false;
  const n = normalizeClubForMatch(clubDisplay);
  if (!n || n.length < 3) return false;
  if (matchSet.has(n)) return true;
  for (const key of matchSet) {
    if (key.length < 5 || n.length < 5) continue;
    const shorter = n.length <= key.length ? n : key;
    const longer = n.length > key.length ? n : key;
    if (shorter.length >= 8 && longer.includes(shorter)) return true;
  }
  return false;
}

/**
 * @param {{ club?: string }[]} players
 * @param {string[]} wikiTitles
 */
export function countRosterPlayersInUclKnockoutClubs(players, wikiTitles) {
  const set = buildUclKnockoutClubMatchSet(wikiTitles);
  if (!set.size) return 0;
  let n = 0;
  for (const p of players || []) {
    if (rosterPlayerInUclKnockoutSet(p.club || "", set)) n += 1;
  }
  return n;
}
