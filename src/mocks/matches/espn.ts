import type { MatchDetailScoreboard, SportMatch } from "@/domain/matches";
import type { Sport } from "@/domain/sports";

import { fixture, team } from "./definitions";
import { espnPackFiles } from "../snapshots/espn";

/**
 * A fixture taken from ESPN by `scripts/sync-espn-matches.mjs`: the match as
 * ESPN reported it, already in the scoreboard's shapes. Live packs are either
 * a finished match replayed to a moment (`source.freeze`) or a game that was in
 * progress when it was fetched.
 *
 * An `attach` pack backs a fixture the catalog already defines: the fixture
 * keeps its id, crest and demo kickoff, and takes the real result from the pack.
 */
export type EspnMatchPack = {
  id: string;
  sport: Sport;
  leagueId: string;
  status: SportMatch["status"];
  kickoff?: string;
  rewardXp?: number;
  volumeOz?: number;
  attach?: boolean;
  homeScore?: number | string;
  awayScore?: number | string;
  liveMinute?: number;
  resultLine?: string;
  tennisSets?: Array<[number, number]>;
  source: { provider: "ESPN"; eventId: string; url: string; date: string; fetchedAt: string };
  home: { id: string; name: string; shortName: string; color: string; secondaryColor: string };
  away: { id: string; name: string; shortName: string; color: string; secondaryColor: string };
  scoreboard: Partial<MatchDetailScoreboard>;
};

const packs = espnPackFiles as EspnMatchPack[];
const packIndex = new Map(packs.map((pack) => [pack.id, pack]));

function toFixture(pack: EspnMatchPack): SportMatch {
  const side = (source: EspnMatchPack["home"]) => team(source.id, source.name, source.shortName, source.color, source.secondaryColor);
  return { ...fixture(pack.id, pack.sport, pack.leagueId, side(pack.home), side(pack.away), pack.kickoff!, pack.status, pack.rewardXp!, pack.volumeOz!, {
    homeScore: pack.homeScore,
    awayScore: pack.awayScore,
    liveMinute: pack.liveMinute,
    resultLine: pack.resultLine,
  }), ...playedAt(pack) };
}

/** A finished match keeps ESPN's real date beside the demo kickoff; a replayed live one stays in the demo clock. */
const playedAt = (pack: EspnMatchPack) => (pack.status === "finished" ? { playedAt: pack.source.date } : {});

const espnFixtures = packs.filter((pack) => !pack.attach).map(toFixture);

/** The fixtures that exist only because of an ESPN pack. */
export function espnFixturesFor(sport: Sport): SportMatch[] {
  return espnFixtures.filter((match) => match.sport === sport);
}

/** A catalog fixture with the real result of the ESPN match backing it. */
export function withEspnResult(match: SportMatch): SportMatch {
  const pack = packIndex.get(match.id);
  if (!pack?.attach) return match;
  return {
    ...match,
    homeScore: pack.homeScore,
    awayScore: pack.awayScore,
    liveMinute: pack.liveMinute ?? match.liveMinute,
    resultLine: pack.resultLine,
    ...playedAt(pack),
    ...(pack.tennisSets ? { tennisSets: pack.tennisSets.map(([homeScore, awayScore]) => ({ homeScore, awayScore })) } : {}),
  };
}

export function espnPackFor(id: string): EspnMatchPack | undefined {
  return packIndex.get(id);
}

/**
 * An attached fixture names its teams with catalog ids ("bengaluru") where the
 * pack has ESPN's ("335970"), so every `teamId` is rewritten to the fixture's.
 */
function remapTeamIds<T>(value: T, ids: Map<string, string>): T {
  if (Array.isArray(value)) return value.map((item) => remapTeamIds(item, ids)) as T;
  if (value && typeof value === "object") {
    return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, key === "teamId" && typeof item === "string" ? ids.get(item) ?? item : remapTeamIds(item, ids)])) as T;
  }
  return value;
}

const scoreboardCache = new Map<string, Partial<MatchDetailScoreboard>>();

/** The pack's scoreboard in the fixture's own team ids. */
export function espnScoreboardFor(match: SportMatch): Partial<MatchDetailScoreboard> | undefined {
  const pack = packIndex.get(match.id);
  if (!pack) return undefined;
  const key = `${match.id}:${match.home.id}:${match.away.id}`;
  let scoreboard = scoreboardCache.get(key);
  if (!scoreboard) {
    const ids = new Map([[pack.home.id, match.home.id], [pack.away.id, match.away.id]]);
    scoreboard = pack.home.id === match.home.id && pack.away.id === match.away.id ? pack.scoreboard : remapTeamIds(pack.scoreboard, ids);
    scoreboardCache.set(key, scoreboard);
  }
  return scoreboard;
}

/** Player dossiers the ESPN packs carry, for the static player pages. */
export const espnPackPlayerParams = packs.flatMap((pack) => (pack.scoreboard.players ?? []).map((player) => ({ matchId: pack.id, playerId: player.id })));
