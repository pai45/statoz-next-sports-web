import { competitionNames } from "./competitions";
import type { PlayerSummary } from "./index";
import { roleGroup } from "./stats";

export function normalizeName(value: string) {
  return value.toLowerCase().normalize("NFKD").replace(/\p{Mark}/gu, "").replace(/ı/g, "i").replace(/ø/g, "o").replace(/[^\p{Letter}\p{Number}]/gu, "");
}

/** What fans call a club, keyed by its full name. Codes used elsewhere in the app are here too. */
const teamAliases: Record<string, string[]> = {
  "Manchester City": ["man city", "mci", "city"],
  "Manchester United": ["man utd", "man united", "manu", "mun", "united"],
  "Tottenham Hotspur": ["spurs", "tot"],
  "Newcastle United": ["newcastle", "toon"], "Nottingham Forest": ["forest"], "Aston Villa": ["villa"],
  "Brighton & Hove Albion": ["brighton"], "AFC Bournemouth": ["bournemouth"], Arsenal: ["gunners"], Liverpool: ["lfc", "reds"], Chelsea: ["cfc", "blues"],
  Barcelona: ["barca", "fcb"], "Real Madrid": ["madrid", "rmcf"], "Atlético Madrid": ["atleti", "atletico"], "Athletic Club": ["athletic bilbao", "bilbao"],
  "Bayern München": ["bayern", "bayern munich"], "Paris Saint-Germain": ["psg"], "Inter Miami CF": ["inter miami"],
  "Royal Challengers Bengaluru": ["bangalore"], "Punjab Kings": ["punjab"],
  "Golden State Warriors": ["gsw", "dubs"], "Los Angeles Lakers": ["la lakers"], "LA Clippers": ["clips"], "Philadelphia 76ers": ["sixers"],
  "New York Knicks": ["nyk"], "San Antonio Spurs": ["sas"], "Cleveland Cavaliers": ["cavs"], "Dallas Mavericks": ["mavs"], "Minnesota Timberwolves": ["wolves"],
  "Oklahoma City Thunder": ["okc"], "Red Bull": ["rbr"],
};
const nicknames: Record<string, string[]> = {
  "football/252107": ["vini", "vini jr", "vinicius jr"], "football/22774": ["cr7"], "football/45843": ["leo messi"], "football/173896": ["mo salah"],
  "cricket/253802": ["king kohli", "vk", "cheeku"], "cricket/34102": ["hitman"], "cricket/28081": ["mahi", "msd", "thala", "mahendra singh dhoni"], "cricket/625383": ["boom"],
  "basketball/1966": ["king james", "lbj"], "basketball/4278073": ["sga"], "basketball/3975": ["steph curry", "chef"], "basketball/5104157": ["wemby"], "basketball/3032977": ["greek freak"], "basketball/3202": ["kd"],
};
const roleAliases: Record<string, string[]> = {
  Goalkeeper: ["keeper", "gk"], Forward: ["striker", "winger", "attacker"], Defender: ["centre back", "full back"],
  Batter: ["batsman"], Wicketkeeper: ["keeper", "wk"], "All-rounder": ["allrounder"],
};
const countryAliases: Record<string, string[]> = { Netherlands: ["holland"], USA: ["united states", "america"], Türkiye: ["turkey"], "Ivory Coast": ["cote divoire"] };

const wordsOf = (value: string) => value.split(/[\s\-'’.&]+/).map(normalizeName).filter(Boolean);

type Entry = { full: string; names: string[]; phrases: Set<string>; words: string[]; teams: string[] };
const index = new WeakMap<PlayerSummary, Entry>();
function entryFor(p: PlayerSummary): Entry {
  let entry = index.get(p);
  if (!entry) {
    const group = roleGroup(p.sport, p.role);
    const teams = p.teams.flatMap(t => [t.team, t.code, ...(teamAliases[t.team] ?? [])]).filter(Boolean);
    const others = [
      ...teams, ...p.teams.flatMap(t => [t.league, competitionNames[t.league]]), p.sport,
      ...(p.country ? [p.country, ...(countryAliases[p.country] ?? [])] : []),
      ...(p.role ? [p.role] : []), ...(group ? [group, group + "s", ...(roleAliases[group] ?? [])] : []),
    ];
    const nick = nicknames[p.sport + "/" + p.id] ?? [];
    entry = {
      full: normalizeName(p.name), names: [...wordsOf(p.name), ...nick.map(normalizeName)],
      phrases: new Set(others.map(normalizeName)), words: [...new Set(others.flatMap(wordsOf))], teams: teams.flatMap(wordsOf),
    };
    index.set(p, entry);
  }
  return entry;
}

/** Edits between two words, counting a swapped pair as one. Stops caring past `limit`. */
function typos(a: string, b: string, limit: number) {
  if (Math.abs(a.length - b.length) > limit) return limit + 1;
  let before: number[] = [];
  let last = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const row = [i];
    for (let j = 1; j <= b.length; j++) {
      row[j] = Math.min(last[j] + 1, row[j - 1] + 1, last[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) row[j] = Math.min(row[j], before[j - 2] + 1);
    }
    before = last;
    last = row;
  }
  return last[b.length];
}

const miss = Infinity;
function wordCost(word: string, e: Entry) {
  if (e.names.includes(word)) return 0;
  if (e.phrases.has(word)) return 1;
  if (e.names.some(n => n.startsWith(word))) return 2;
  if (e.words.includes(word)) return 3;
  if (word.length > 1 && e.words.some(w => w.startsWith(word))) return 4;
  if (word.length > 3 && e.names.some(n => n.includes(word))) return 5;
  return miss;
}
function fuzzyCost(word: string, e: Entry) {
  const exact = wordCost(word, e);
  if (exact !== miss) return exact;
  const limit = word.length > 7 ? 2 : word.length > 3 ? 1 : 0;
  if (!limit) return miss;
  const name = Math.min(...e.names.map(n => typos(word, n, limit)));
  if (name <= limit) return 5 + name;
  return word.length > 5 && e.teams.some(t => typos(word, t, limit) <= limit) ? 8 : miss;
}

/** Matches names, nicknames, clubs, countries, roles and leagues. Falls back to near spellings when nothing fits. */
export function findPlayers<T extends PlayerSummary>(players: T[], input: string): { players: T[]; fuzzy: boolean } {
  const whole = normalizeName(input);
  if (!whole) return { players: input.trim() ? [] : players, fuzzy: false };
  const words = wordsOf(input);
  function run(cost: typeof wordCost) {
    return players.flatMap(player => {
      const e = entryFor(player);
      const phrase = e.full === whole || e.names.includes(whole) ? 0 : e.phrases.has(whole) ? 1 : e.full.startsWith(whole) ? 1.5 : miss;
      const each = words.length > 1 ? Math.max(...words.map(w => cost(w, e))) + .5 : cost(whole, e);
      const rank = Math.min(phrase, each);
      return rank === miss ? [] : [{ player, rank }];
    }).sort((a, b) => a.rank - b.rank).map(found => found.player);
  }
  const exact = run(wordCost);
  return exact.length ? { players: exact, fuzzy: false } : { players: run(fuzzyCost), fuzzy: true };
}
export function searchPlayers<T extends PlayerSummary>(players: T[], input: string) {
  return findPlayers(players, input).players;
}

/** Whether two spellings, such as "Man City" and "Manchester City", are the same club. */
export function sameTeam(full: string, other: string) {
  const names = [full, ...(teamAliases[full] ?? [])].map(normalizeName);
  return names.includes(normalizeName(other));
}
