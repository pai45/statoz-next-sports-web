import type { Player, PlayerCareer } from "./index";
import type { PlayerRecord } from "./season-map";
import { careerScopes, competitionNames } from "./competitions";
import { counted, headlineStats, roleGroup, thousands } from "./stats";

const list = (words: string[]) => words.length < 2 ? words.join("") : words.slice(0, -1).join(", ") + " and " + words.at(-1);
const some = (value: string | number, stat: string) => `${thousands(String(value))} ${counted(String(value), stat).toLowerCase()}`;

/** A player in a few plain sentences, from the figures on the page. */
export function aboutPlayer(p: Player, { age, record, career, season, stats }: { age?: number; record?: PlayerRecord; career?: PlayerCareer; season?: string; stats: Record<string, string> }): string[] {
  const role = p.sport === "basketball" ? `${competitionNames[p.teams[0]?.league] ?? ""} ${(p.role ?? "player").toLowerCase()}`.trim() : p.sport === "motorsport" ? "Formula 1 driver" : p.sport === "cricket" ? "cricketer" : (p.role ?? "footballer").toLowerCase();
  const club = p.teams[0]?.team, plays = club && club !== p.country ? p.sport === "motorsport" ? ` who drives for ${club}` : ` who plays for ${club}` : "";
  const lines = [`${p.name} is a${age ? ` ${age}-year-old` : ""} ${role}${p.country ? ` from ${/^(Netherlands|USA|United|Czech Republic|Dominican Republic|Philippines|Gambia|Bahamas|Central African)/.test(p.country) ? "the " : ""}${p.country}` : ""}${plays}.`.replace(/ a (8|18|NBA)/, " an $1")];
  const football = p.sport === "football", keeper = football && roleGroup(p.sport, p.role) === "Goalkeeper", goals = football && !keeper;
  if (season && football && Number(stats.Appearances)) lines.push(`${season}: ${(keeper ? ["Clean sheets", "Saves"] : ["Goals", "Assists"]).map(key => some(stats[key] ?? 0, key)).join(" and ")} in ${thousands(stats.Appearances)} ${stats.Appearances === "1" ? "match" : "matches"}.`);
  else if (season) { const top = headlineStats(p.sport, p.role, stats).slice(0, 3); if (top.length) lines.push(`${season}: ${list(top.map(([k, v]) => /average|rate|economy|%|score$|best/i.test(k) ? `${k.toLowerCase()} ${v}` : some(v, k.replace(" / game", ""))))}${top.every(([k]) => k.endsWith(" / game")) ? " a game" : ""}.`); }
  const clubs = (record?.clubs ?? []).filter(c => c.apps);
  if (clubs.length > 1) lines.push(`League career: ${thousands(String(clubs.reduce((n, c) => n + c.apps!, 0)))} matches${goals ? ` and ${some(clubs.reduce((n, c) => n + (c.goals ?? 0), 0), "Goals")}` : ""} for ${new Set(clubs.map(c => c.name)).size} clubs.`);
  const won = record?.trophies.flatMap(t => t.won) ?? [], total = won.reduce((n, w) => n + w.seasons.length, 0);
  if (total && p.sport === "football") { const best = ["FIFA World Cup", "UEFA Champions League", "UEFA European Championship", "Copa América", "Copa Libertadores", "Premier League", "La Liga"].filter(name => won.some(w => w.name === name)).slice(0, 2); lines.push(`${total} team ${total === 1 ? "trophy" : "trophies"}${best.length && total > 1 ? `, including the ${list(best)}` : ""}.`); }
  if (career?.formats?.length) { const top = career.formats.filter(f => f.stats.Matches && careerScopes.some(key => competitionNames[key] === f.name)).map(f => `${thousands(f.stats.Matches)} ${f.name}${f.stats.Matches === "1" ? "" : "s"}`); if (top.length) lines.push(`Internationals: ${list(top)}.`); }
  return lines;
}
