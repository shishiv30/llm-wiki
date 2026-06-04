/**
 * Consensus “anchor” names for global Top-100 table ranking (display score only).
 * Does not affect playerLatestFormScore / team dataScore / blendedScore.
 * Kept in one module for `build_report.mjs` and `audit_top50_stars.mjs`.
 */

/** @type {{ rank: number; name: string; note: string }[]} */
export const STAR_ANCHORS = [
  { rank: 1, name: "Kylian Mbappé", note: "France" },
  { rank: 2, name: "Erling Haaland", note: "Norway" },
  { rank: 3, name: "Vinícius Júnior", note: "Brazil" },
  { rank: 4, name: "Jude Bellingham", note: "England" },
  { rank: 5, name: "Rodri", note: "Spain" },
  { rank: 6, name: "Mohamed Salah", note: "Egypt (outside 16 NT model)" },
  { rank: 7, name: "Harry Kane", note: "England" },
  { rank: 8, name: "Lamine Yamal", note: "Spain" },
  { rank: 9, name: "Phil Foden", note: "England" },
  { rank: 10, name: "Florian Wirtz", note: "Germany" },
  { rank: 11, name: "Jamal Musiala", note: "Germany" },
  { rank: 12, name: "Bukayo Saka", note: "England" },
  { rank: 13, name: "Kevin De Bruyne", note: "Belgium" },
  { rank: 14, name: "Bruno Fernandes", note: "Portugal" },
  { rank: 15, name: "Bernardo Silva", note: "Portugal" },
  { rank: 16, name: "Federico Valverde", note: "Uruguay" },
  { rank: 17, name: "Julián Alvarez", note: "Argentina" },
  { rank: 18, name: "Lautaro Martínez", note: "Argentina" },
  { rank: 19, name: "Lionel Messi", note: "Argentina" },
  { rank: 20, name: "Luka Modrić", note: "Croatia" },
  { rank: 21, name: "Virgil van Dijk", note: "Netherlands" },
  { rank: 22, name: "Thibaut Courtois", note: "Belgium" },
  { rank: 23, name: "Alisson", note: "Brazil" },
  { rank: 24, name: "Ederson", note: "Brazil" },
  { rank: 25, name: "Achraf Hakimi", note: "Morocco" },
  { rank: 26, name: "Rafael Leão", note: "Portugal" },
  { rank: 27, name: "Robert Lewandowski", note: "Poland (outside 16 NT model)" },
  { rank: 28, name: "Victor Osimhen", note: "Nigeria (outside 16 NT model)" },
  { rank: 29, name: "Son Heung-min", note: "South Korea (outside 16 NT model)" },
  { rank: 30, name: "Martin Ødegaard", note: "Norway" },
  { rank: 31, name: "Khvicha Kvaratskhelia", note: "Georgia (outside 16 NT model)" },
  { rank: 32, name: "Nicolò Barella", note: "Italy (outside 16 NT model)" },
  { rank: 33, name: "Alphonso Davies", note: "Canada (outside 16 NT model)" },
  { rank: 34, name: "William Saliba", note: "France" },
  { rank: 35, name: "Declan Rice", note: "England" },
  { rank: 36, name: "Joshua Kimmich", note: "Germany" },
  { rank: 37, name: "Leroy Sané", note: "Germany" },
  { rank: 38, name: "Trent Alexander-Arnold", note: "England" },
  { rank: 39, name: "Cole Palmer", note: "England" },
  { rank: 40, name: "Mike Maignan", note: "France" },
  { rank: 41, name: "Gianluigi Donnarumma", note: "Italy (outside 16 NT model)" },
  { rank: 42, name: "Jan Oblak", note: "Slovenia (outside 16 NT model)" },
  { rank: 43, name: "Manuel Neuer", note: "Germany" },
  { rank: 44, name: "Antonio Rüdiger", note: "Germany" },
  { rank: 45, name: "David Raya", note: "Spain" },
  { rank: 46, name: "Unai Simón", note: "Spain" },
  { rank: 47, name: "Jules Koundé", note: "France" },
  { rank: 48, name: "Ousmane Dembélé", note: "France" },
  { rank: 49, name: "Randal Kolo Muani", note: "France" },
  { rank: 50, name: "Pedri", note: "Spain" },
];

/** Added only to top-players **table** score (not to squadFormTop26 / dataScore). */
export const STAR_TABLE_BONUS_PER_RANK = 0.11;

/** ASCII fold for loose name match (same idea as report_template / audit). */
export function foldStarName(s) {
  if (!s || typeof s !== "string") return "";
  try {
    return s
      .normalize("NFD")
      .replace(/\p{M}+/gu, "")
      .toLowerCase()
      .replace(/\s+/g, " ")
      .trim();
  } catch {
    return s.toLowerCase().replace(/\s+/g, " ").trim();
  }
}

const BONUS_BY_FOLD = new Map();
for (const e of STAR_ANCHORS) {
  BONUS_BY_FOLD.set(foldStarName(e.name), (51 - e.rank) * STAR_TABLE_BONUS_PER_RANK);
}

/** @param {string} playerName */
export function starAnchorTableBonus(playerName) {
  return BONUS_BY_FOLD.get(foldStarName(playerName)) ?? 0;
}
