import type { Sport } from "@/domain/sports";
import { cricketGroups, cricketScopes, nationalKits } from "./competitions";
import type { PlayerSummary, PlayerTeam } from "./index";
import { normalizeName } from "./search";
import { scoreKeys } from "./table";

/**
 * The lists the player pages download when they need them. Repeated words are stored once and rows are arrays,
 * so every player in five sports costs less than one large photo.
 */
type PersonRow = [sport: number, id: string, name: string, teams: number[], role: number, country: number, image: string | 0, thumb: 0 | 1, number: string | 0, kit: (string | undefined)[] | 0, metric: number, value: string | 0, season: number, formats: number];
export type PeopleFile = { sports: Sport[]; words: string[]; teams: PlayerTeam[]; rows: PersonRow[] };

/** Portraits come in two web sizes: thumbs for lists, photos for the large ones. */
export function thumbPath(sport: string, image: string, size: "thumbs" | "photos" = "thumbs") {
  return `/assets/players/${size}/${sport}/${normalizeName(image.split("/").at(-1)!.replace(/\.\w+$/, ""))}.webp`;
}
function indexer<T>(list: T[], key: (value: T) => string) {
  const known = new Map(list.map((value, i) => [key(value), i]));
  return (value: T) => known.get(key(value)) ?? (known.set(key(value), list.length), list.push(value) - 1);
}
export function encodePeople(players: PlayerSummary[]): PeopleFile {
  const sports: Sport[] = [], words = [""], teams: PlayerTeam[] = [];
  const sport = indexer(sports, v => v), word = indexer(words, v => v), team = indexer(teams, t => JSON.stringify(t));
  return { sports, words, teams, rows: players.map(p => [sport(p.sport), p.id, p.name, p.teams.map(team), word(p.role ?? ""), word(p.country ?? ""), p.image ?? 0, p.thumb && p.thumb !== p.image ? 1 : 0, p.number ?? 0, p.image ? 0 : p.kit ?? 0,
    word(p.metric ?? ""), p.value ?? 0, word(p.season ?? ""), (p.formats ?? []).reduce((bits, key) => bits + 2 ** cricketScopes.indexOf(key), 0)]) };
}
export function decodePeople({ sports, words, teams, rows }: PeopleFile): PlayerSummary[] {
  return rows.map(([sport, id, name, own, role, country, image, thumb, number, kit, metric, value, season, formats]) => ({
    sport: sports[sport], id, name, teams: own.map(i => teams[i]), role: words[role] || undefined, country: words[country] || undefined,
    image: image || undefined, thumb: image ? thumb ? thumbPath(sports[sport], image) : image : undefined, number: number || undefined, kit: kit || undefined,
    metric: words[metric] || undefined, value: value || undefined, season: words[season] || undefined,
    ...(formats ? { formats: cricketScopes.filter((_, i) => Math.floor(formats / 2 ** i) % 2) } : {}),
  }));
}

/** Strengths as a share of peers beaten. Players who share `axes` can be drawn over each other. */
export type Shape = { axes: number; peers: string; shares: number[] };
export type StatRow = [id: string, who: [name: string, team: string, code: string] | 0, thin: number, shape: [axes: number, peers: number, shares: number[]] | 0, ...values: string[]];
/** Season figures for one sport or cricket competition: column names once, then a row a player. */
export type StatFile = { season?: string; to?: string; columns: string[]; axes: string[][]; peers: string[]; rows: StatRow[]; career?: StatRow[] };
export type RankingsFile = { date: string; boards: { format: string; kind: string; rows: [idOrName: string, rating: number][] }[] };

export const statsOf = (file: StatFile, row: StatRow): Record<string, string> => Object.fromEntries(file.columns.flatMap((key, i) => row[i + 4] ? [[key, row[i + 4] as string]] : []));
export const shapeOf = (file: StatFile, row?: StatRow): Shape | undefined => row?.[3] ? { axes: row[3][0], peers: file.peers[row[3][1]], shares: row[3][2] } : undefined;

const international = new Set([...cricketGroups[0].scopes, ...cricketGroups[1].scopes]);
/** People with the figures of one file, ready for a table or a leader board. A cricket competition lists only those who played in it. */
export function withScores(people: PlayerSummary[], sport: Sport, file: StatFile, scope?: string, career = false): PlayerSummary[] {
  const at = scoreKeys[sport].map(key => file.columns.indexOf(key));
  const rows = career ? file.career ?? [] : file.rows;
  const scores = (row: StatRow) => at.map(i => i < 0 ? "" : row[i + 4] as string ?? "");
  const own = new Map(people.filter(p => p.sport === sport).map(p => [p.id, p]));
  if (!scope) {
    const byId = new Map(rows.map(row => [row[0], row]));
    return [...own.values()].map(p => { const row = byId.get(p.id); return row ? { ...p, scores: scores(row), thin: row[2] || undefined } : p; });
  }
  return rows.flatMap(row => {
    const known = own.get(row[0]), who = row[1];
    const national = known?.teams.find(t => t.league === "intl");
    const team = who ? { league: scope, team: who[1], code: who[2] } : { ...(national ?? { team: known?.country ?? "", code: "" }), league: scope };
    if (!known && !who) return [];
    const kit = international.has(scope) ? nationalKits[team.team] : undefined;
    const base = known ?? { sport, id: row[0], name: (who as string[])[0], teams: [], unlisted: true };
    return [{ ...base, ...(kit ? { kit } : {}), teams: [team], scores: scores(row), thin: row[2] || undefined, season: career ? "Career" : file.season }];
  });
}
