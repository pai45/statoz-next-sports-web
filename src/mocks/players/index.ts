import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { cardGamePortraitFor } from "@/features/packs/data/portrait-assets.card-game.generated";
import { boardsFor, careerScopes, createStandings, cricketScopes, encodePeople, headlineStat, inOrder, mainBoards, leaders, normalizeName, playerPath, roleGroup, sameTeam, scoreKeys, statGroups, thumbPath, withScores, type Board, type ClubSpell, type Player, type PlayerCareer, type PlayerMap, type PlayerRecord, type TrophyShelf, type PlayerRank, type PlayerStandings, type PlayerSummary, type PlayerView, type StatFile, type StatRow } from "@/domain/players";
import { crestForSport, type SportTeam } from "@/domain/matches";
import { sportOrder, type Sport } from "@/domain/sports";
import type { SearchDirectory } from "@/features/matches/match-search";
import { leagueHubs, withInk } from "@/mocks/leagues";
import { footballPlayerCards } from "@/mocks/packs/football-cards";
import { selectPublishedPlayers } from "./publication";
import { careerStats, careerThin, cricketCareer, cricketViews, formatsOf, iccRanksOf, poolOf, rankings, withCricketers } from "./cricket";

export { iccRanksOf } from "./cricket";

// Build-only. Keep full biographies, split stats and match logs out of the search payload.
const read = <T,>(name: string): T => JSON.parse(readFileSync(join(process.cwd(), "src/mocks/players", name), "utf8"));
const maps = read<Record<string, PlayerMap>>("maps.json");
/** Season detail for the MLS players here, and everyone else in that league to rank them against. */
const mls = read<{ detail: Record<string, Record<string, string>>; peers: { id: string; role?: string; stats: Record<string, string> }[] }>("mls.json");
const records: Player[] = withCricketers(read<Player[]>("espn.json")).map(p => {
  if (p.sport !== "football") return p;
  const xg = maps["football/" + p.id]?.xg;
  // A few come with a spot from one line-up, such as "Center Right Forward".
  return { ...p, role: roleGroup("football", p.role) ?? p.role, stats: { ...p.stats, ...mls.detail[p.id], ...(xg ? { "Expected goals": xg[0].toFixed(1), "xG on target": xg[1].toFixed(1) } : {}) } };
});
const mlsSeason = records.find(p => p.teams[0].league === "mls" && p.season)?.season;
const mlsPeers: Player[] = mls.peers.map(({ id, role, stats }) => ({ sport: "football", id, name: "", role, teams: [{ league: "mls", team: "", code: "" }], bio: {}, season: mlsSeason, stats, matches: [] }));

/** Card art is filed by shirt name, so it is matched through the card's full name and country. */
const footballArt = new Map(footballPlayerCards.map(card => [normalizeName(card.name) + "|" + normalizeName(card.country), cardGamePortraitFor("football", card.shortName)]));
const footballByHand: Record<string, string> = { "253989": "Haaland", "231388": "Mbappé", "291281": "Bellingham", "280555": "Saka", "362150": "Yamal" };
/** Art that does not look like the player. They wear their club shirt instead. */
const wrongLikeness = new Set(["basketball/3945274", "basketball/3975"]);

export function portraitFor(p: Pick<Player, "sport" | "id" | "name" | "country">) {
  if (wrongLikeness.has(p.sport + "/" + p.id)) return undefined;
  if (p.sport !== "football") return cardGamePortraitFor(p.sport, p.name);
  return footballArt.get(normalizeName(p.name) + "|" + normalizeName(p.country ?? "")) ?? cardGamePortraitFor("football", footballByHand[p.id] ?? "");
}

/** The league tables a fan would look someone up in. */
const boards: Record<string, string[]> = {
  football: ["Goals", "Assists", "Saves", "Clean sheets", "Shots", "Chances created"], cricket: ["Runs", "Wickets", "Sixes", "50+ scores"], tennis: ["Titles"],
  basketball: ["Points / game", "Rebounds / game", "Assists / game", "Steals / game", "Blocks / game"], motorsport: ["Points", "Wins", "Podiums"],
};
const leagues = new Map<string, Player[]>();
for (const p of records) if (p.season) leagues.set(p.season, [...(leagues.get(p.season) ?? []), p]);
/** Whole leagues only: a place among a handful of tracked players would mean nothing. */
const ranked = [...leagues.values()].filter(list => list.length > 20 && list.filter(p => Object.keys(p.stats).length).length > 20 && !["mls", "wnba"].includes(list[0].teams[0].league));
/** Boards that decide who counts as a top player. The rest only show a place on the profile. */
const deciding = new Set(["Goals", "Assists", "Saves", "Runs", "Wickets", "Titles", "Points / game", "Rebounds / game", "Assists / game", "Points"]);
/** Too little of a season for an average to mean much. 1 covers the main numbers, 2 a cricketer's bowling. */
const thin = new Map<Player, number>();
const small = { has: (p: Player) => Boolean((thin.get(p) ?? 0) & 1) };
const places = new Map<Player, PlayerRank[]>();
for (const list of ranked) {
  const key = list[0].sport === "football" ? "Minutes" : "Games";
  const most = Math.max(...list.map(p => Number(p.stats[key]) || 0));
  for (const p of list) thin.set(p, p.sport === "cricket" ? (Number(p.stats["Balls faced"]) < 80 ? 1 : 0) + (Number(p.stats["Balls bowled"]) < 96 ? 2 : 0)
    : p.sport === "football" ? Number((Number(p.stats.Minutes) || 0) < most / 4) : p.sport === "basketball" ? Number(Number(p.stats.Games) < most / 2) : 0);
  for (const metric of boards[list[0].sport]) {
    const board = list.filter(p => Number(p.stats[metric]) > 0 && (p.sport !== "basketball" || !small.has(p))).sort((a, b) => Number(b.stats[metric]) - Number(a.stats[metric]));
    let place = 0;
    board.forEach((p, i) => {
      if (!i || p.stats[metric] !== board[i - 1].stats[metric]) place = i + 1;
      places.set(p, [...(places.get(p) ?? []), { metric, place, league: p.teams[0].league }]);
    });
  }
}
/** Scorers, wicket takers and points lead; the other boards count for less. */
const headline = new Set(["Goals", "Runs", "Wickets", "Points / game", "Points", "Titles"]);
const best = (p: Player) => Math.min(999, ...(p.sport === "cricket" ? iccRanksOf(p.id).map(r => r.place * 2 + 1) : []), ...(places.get(p) ?? []).filter(r => deciding.has(r.metric)).map(r => headline.has(r.metric) ? r.place : r.place * 4 + 4));

/** The web copy of a portrait, or the original art until scripts/build-player-thumbs.mjs has run. */
const sized = (sport: string, art: string, size: "thumbs" | "photos") => {
  const copy = thumbPath(sport, art, size);
  return existsSync(join(process.cwd(), "public", copy)) ? copy : art;
};
export const allPlayers: Player[] = records.map(record => {
  const art = portraitFor(record);
  return {
    ...record, image: art && sized(record.sport, art, "photos"), thumb: art && sized(record.sport, art, "thumbs"),
    ranks: places.get(record)?.sort((a, b) => a.place - b.place), order: best(record),
  };
}).sort((a, b) => a.order - b.order || Number(!!b.image) - Number(!!a.image)
  || Number(b.stats.Appearances ?? b.stats.Games ?? 0) - Number(a.stats.Appearances ?? a.stats.Games ?? 0) || a.name.localeCompare(b.name, "en"))
  .map(({ order, ...player }) => { void order; return player; });

// Local development retains every profile. GitHub Pages publishes the ranked
// half of each sport to keep its static export within the site's size budget.
export const players = process.env.GITHUB_PAGES === "true" ? selectPublishedPlayers(allPlayers) : allPlayers;

const byPath = new Map(players.map(p => [playerPath(p.sport, p.id), p]));
export function playerByPath(path: string) { return byPath.get(path); }
const cricketers = new Map(players.filter(p => p.sport === "cricket").map(p => [p.id, p]));
const standings = createStandings([...players, ...mlsPeers]);
/** Every format and competition of a cricketer, and the one played most recently. */
export const viewsOf = (p: Player): { views: PlayerView[]; opening?: string } => p.sport === "cricket" ? cricketViews(p, cricketers, () => standings.of(p)) : { views: [] };

/** Leaders first, so an unsorted list opens on players people know. Scores follow the order of scoreKeys. */
const thinPaths = new Map([...thin].filter(([, level]) => level).map(([p, level]) => [playerPath(p.sport, p.id), level]));
export const directory: PlayerSummary[] = players.map(({ id, name, sport, teams, image, thumb, kit, role, number, country, stats, season }) => {
  const p = byPath.get(playerPath(sport, id))!, formats = sport === "cricket" ? formatsOf(p) : undefined;
  let [metric, value] = headlineStat(sport, role, stats) ?? [];
  if (sport === "cricket") {
    // This year's internationals first, then any other season, then a career. The number says which cricket it is from.
    const latest = (v: PlayerView) => v.matches[0]?.date ?? "";
    const views = [...viewsOf(p).views].sort((a, b) => Number(careerScopes.includes(b.key)) - Number(careerScopes.includes(a.key)) || latest(b).localeCompare(latest(a)));
    const found = views.flatMap(v => { const own = headlineStat(sport, role, v.stats); return own ? [[v.label, ...own]] : []; })[0] ?? views.flatMap(v => { const own = headlineStat(sport, role, v.career ?? {}); return own ? [[v.label + " career", ...own]] : []; })[0];
    if (found) [metric, value] = [`${found[0]} ${found[1].toLowerCase()}`, found[2]];
  }
  const scores = Object.keys(stats).length ? scoreKeys[sport].map(key => stats[key] ?? "") : undefined;
  return { id, name, sport, teams, image, thumb, kit: thumb ? undefined : kit, role, number, country, metric, value, season, scores, thin: thinPaths.get(playerPath(sport, id)), formats };
});

export const standingsFor = standings.of;
/** The figures of one sport or cricket competition in the form pages download. */
type Entry = { p: Player; who: StatRow[1]; stats: Record<string, string>; thin: number; standing?: PlayerStandings };
function statFile(sport: Sport, entries: Entry[], career?: Entry[]): StatFile {
  const used = new Set([...entries, ...(career ?? [])].flatMap(e => Object.keys(e.stats)));
  const known = [...new Set([...entries, ...(career ?? [])].flatMap(e => statGroups(sport, e.stats).flatMap(g => g.stats.map(([key]) => key))))];
  const columns = [...new Set([...known, ...scoreKeys[sport].filter(key => used.has(key))])];
  const axes: string[][] = [], peers: string[] = [];
  const place = <T,>(list: T[], value: T, same: (v: T) => boolean) => { const at = list.findIndex(same); return at < 0 ? list.push(value) - 1 : at; };
  const row = ({ p, who, stats, thin, standing }: Entry): StatRow => {
    const names = standing?.shape.map(s => s.stat) ?? [];
    return [p.id, who, thin, names.length ? [place(axes, names, v => v.join() === names.join()), place(peers, standing!.peers, v => v === standing!.peers), standing!.shape.map(s => s.share)] : 0, ...columns.map(key => stats[key] ?? "")];
  };
  return { columns, axes, peers, rows: entries.map(row), ...(career ? { career: career.map(row) } : {}) };
}
function sportFile(sport: Sport): StatFile {
  return statFile(sport, players.filter(p => p.sport === sport && Object.keys(p.stats).length).map(p => ({ p, who: 0, stats: p.stats, thin: thinPaths.get(playerPath(sport, p.id)) ?? 0, standing: standings.of(p) })));
}
function cricketFile(scope: string): StatFile {
  if (scope === "ipl") {
    const file = statFile("cricket", players.filter(p => p.sport === "cricket" && p.season).map(p => ({ p, who: [p.name, p.teams[0].team, p.teams[0].code], stats: p.stats, thin: thinPaths.get(playerPath("cricket", p.id)) ?? 0, standing: standings.of(p) })));
    return { season: "2026", ...file };
  }
  const pool = poolOf(scope, cricketers)!;
  // A country is on the player already; a club has to come with the row.
  const entries = pool.scope.rows.map((r): Entry => { const p = pool.entries.get(r.id)!; return { p, who: careerScopes.includes(scope) && cricketers.has(r.id) ? 0 : [p.name, r.team, r.code], stats: r.stats, thin: r.thin, standing: cricketers.has(r.id) ? pool.of(p) : undefined }; });
  const career = careerScopes.includes(scope) ? [...cricketers.values()].flatMap((p): Entry[] => { const stats = careerStats(p.id, scope); return stats ? [{ p, who: 0, stats, thin: careerThin(scope, stats) }] : []; }) : undefined;
  // Best first, counting a wicket as 25 runs, so a list opens on the people who shaped the competition.
  const worth = (e: Entry) => Number(e.stats.Runs ?? 0) + 25 * Number(e.stats.Wickets ?? 0);
  const best = (list: Entry[]) => list.sort((a, b) => worth(b) - worth(a));
  return { season: pool.scope.season, to: pool.scope.to, ...statFile("cricket", best(entries), career && best(career)) };
}
/** The league and team pages the search can open. */
const searchDirectory = (): SearchDirectory => ({
  leagues: ["epl", "laliga", "ipl", "nba", "f1", "fifa", "t20i", "mls", "wnba", "indy"].flatMap(id => leagueHubs.find(league => league.id === id) ?? [])
    .map(({ id, sport, name, fullName, shortCode }) => ({ id, sport, name, fullName, shortCode })),
  teams: leagueHubs.filter(league => ["football", "cricket", "basketball"].includes(league.sport)).flatMap(league =>
    league.teams
      .map(({ id, name, shortName, color, secondaryColor, badgeTextColor, crest }) => ({ league: league.id, sport: league.sport, team: { id, name, shortName, color, secondaryColor, badgeTextColor, crest } }))),
});
/** Everything under /players-data, by file name. */
export const dataFiles: Record<string, () => unknown> = {
  "people.json": () => encodePeople(directory),
  ...Object.fromEntries(sportOrder.filter(sport => sport !== "cricket").map(sport => [sport + ".json", () => sportFile(sport)])),
  ...Object.fromEntries(cricketScopes.map(scope => [`cricket-${scope}.json`, () => cricketFile(scope)])),
  "cricket-rankings.json": () => rankings,
  "teams.json": searchDirectory,
};
const seasonOf = (scope: string) => scope === "ipl" ? "2026" : poolOf(scope, cricketers)!.scope.season;
/** The boards the page opens on, ready in its first HTML. */
export const openingBoards: { board: Board; top: PlayerSummary[]; season?: string }[] = mainBoards.map(board => ({ board, season: board.sport === "cricket" ? seasonOf(board.league) : undefined, top: leaders(board.sport === "cricket" ? withScores(directory, "cricket", cricketFile(board.league), board.league) : directory, board) }));
/** Pairs a fan would argue about, for anyone who opens the comparison without a player in mind. */
export const matchUps: [PlayerSummary, PlayerSummary][] = ([["football/253989", "football/231388"], ["cricket/253802", "cricket/348144"], ["basketball/3112335", "basketball/4278073"], ["cricket/625383", "cricket/550215"], ["motorsport/4665", "motorsport/5579"], ["cricket/303669", "cricket/267192"]])
  .map(pair => pair.map(key => directory.find(p => p.sport + "/" + p.id === key))).filter((pair): pair is [PlayerSummary, PlayerSummary] => pair.every(Boolean)).map(([a, b]) => [{ ...a, scores: undefined }, { ...b, scores: undefined }]);
const summaries = new Map(directory.map(p => [playerPath(p.sport, p.id), p]));
export function similarPlayers(p: Player): PlayerSummary[] {
  const opening = p.sport === "cricket" ? viewsOf(p).opening : undefined;
  const pool = opening && opening !== "ipl" ? poolOf(opening, cricketers) : undefined, entry = pool?.entries.get(p.id);
  // Someone in the same form in the format they play now, or in the IPL.
  const near = entry ? pool!.similar(entry).filter(o => cricketers.has(o.id)) : [];
  return (near.length ? near : standings.similar(p, 40)).flatMap(o => summaries.get(playerPath(o.sport, o.id)) ?? []).slice(0, 4).map(o => ({ ...o, scores: undefined }));
}

let careers: Record<string, PlayerCareer> | undefined;
/** Read on demand: only a profile needs it. */
export function careerFor(p: Player): PlayerCareer | undefined {
  if (p.sport === "cricket") return cricketCareer(p);
  careers ??= read<Record<string, PlayerCareer>>("career.json");
  return careers[p.sport + "/" + p.id];
}

export const mapFor = (p: Player): PlayerMap | undefined => maps[p.sport + "/" + p.id];

type Spell = Omit<ClubSpell, "badge">;
const honours = read<Record<string, { clubs: Spell[]; national?: Spell[]; trophies?: { team: string; won: { name: string; seasons: string[] }[] }[] }>>("honours.json");
const clubLooks = read<Record<string, [code: string, color: string, alt?: string]>>("clubs.json");
/** A club anywhere in the world as a badge: its own code and colours, or initials on slate. */
function clubBadge(name: string, sport: Sport): SportTeam {
  const [code, color, alt] = clubLooks[name] ?? [name.replace(/[^\p{L} ]/gu, "").split(" ").filter(Boolean).map((w, _, all) => all.length > 1 ? w[0] : w.slice(0, 3)).join("").slice(0, 3).toUpperCase(), "3b4a66", "8494ad"];
  return withInk({ id: name, name, shortName: code.slice(0, 4), color: "#" + color, secondaryColor: alt ? "#" + alt : undefined, crest: crestForSport(sport) });
}
const nbaBadges = new Map(leagueHubs.find(league => league.id === "nba")!.teams.map(team => [team.name, team]));
const nbaBadge = (name: string) => { const found = [...nbaBadges].find(([own]) => sameTeam(name, own) || normalizeName(name).endsWith(normalizeName(own)))?.[1]; return found ?? clubBadge(name, "basketball"); };
const youth = /\bU-?\d\d\b/, reserves = /\s(B|C|II|III|2|3)$/;
/** Clubs, caps, trophies and seasons, ready to draw. */
export function recordFor(p: Player): PlayerRecord | undefined {
  if (p.sport !== "football" && p.sport !== "basketball") return undefined;
  const badge = (name: string) => p.sport === "basketball" ? nbaBadge(name) : clubBadge(name, "football");
  const career = careerFor(p), own = honours[p.id], football = p.sport === "football";
  const seasons = inOrder((career?.seasons ?? []).flatMap(s => s.team ? [{ season: s.season, team: s.team, badge: badge(s.team), stats: s.stats }] : []));
  const latest = <T extends { years: string }>(list: T[]) => [...list].reverse();
  // Second teams and youth caps only tell the story of someone with nothing above them yet.
  const first = own?.clubs.filter(c => !reserves.test(c.name) && c.apps !== undefined) ?? [], senior = own?.national?.filter(c => !youth.test(c.name)) ?? [];
  const clubs = football ? latest(first.length ? first : own?.clubs ?? []) : (career?.teams ?? []).map(t => ({ name: t.name, years: t.years.replace(/\*/g, "") }));
  const national = football ? (senior.length ? latest(senior) : latest(own?.national ?? []).slice(0, 1)) : [];
  const trophies: TrophyShelf[] = football ? [...own?.trophies ?? []].sort((a, b) => Number(youth.test(a.team)) - Number(youth.test(b.team))).map(t => ({ team: t.team, badge: badge(t.team), won: t.won })) : career?.honours?.length ? [{ won: career.honours.map(h => ({ name: h.name, seasons: h.seasons })) }] : [];
  if (!clubs.length && !seasons.length && !trophies.length) return undefined;
  return { clubs: clubs.map(c => ({ ...c, badge: badge(c.name) })), national: national.map(c => ({ ...c, badge: badge(c.name) })), trophies, seasons };
}

const fielded = new Map<string, PlayerSummary[]>();
/** Everybody with figures in a league, and those figures. A cricketer has others in every competition. */
function peopleOf(sport: Sport, league: string): PlayerSummary[] {
  if (!fielded.has(league)) fielded.set(league, sport === "cricket" && cricketScopes.includes(league) ? withScores(directory, "cricket", cricketFile(league), league) : directory.filter(p => p.teams[0].league === league));
  return fielded.get(league)!;
}
/** The leaders of one league in each figure worth a board. */
export function leagueBoards(sport: Sport, league: string, count = 10): { stat: string; top: PlayerSummary[] }[] {
  return boardsFor(sport, league).map(board => ({ stat: board.stat, top: leaders(peopleOf(sport, league), board, count) })).filter(({ top }) => top.length > 2);
}
/** One side's people in a league, with their figures there. */
export const sidePlayers = (sport: Sport, league: string, team: Pick<SportTeam, "id" | "name" | "shortName">): PlayerSummary[] =>
  peopleOf(sport, league).filter(p => p.teams[0].id === team.id || p.teams[0].code === team.shortName || sameTeam(p.teams[0].team, team.name));

export function teamRoster(league: string, id: string, code: string) {
  return directory.filter(p => p.teams.some(t => t.league === league && (t.id === id || t.code === code)));
}
