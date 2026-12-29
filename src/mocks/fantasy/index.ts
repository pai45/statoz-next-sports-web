import { emptyTeam, fillTeam, formationOrder, indexPlayers, rankEntrants, type FantasyContest, type FantasyRound } from "@/domain/fantasy";
import { bestTeam } from "@/domain/fantasy/best-team";
import type { SportMatch } from "@/domain/matches";
import { rivalRoster } from "@/mocks/leaderboard/rivals";
import { matchById } from "@/mocks/matches";

import { contestFiles } from "./contests";

/**
 * Server-side only: import it from a page, never from a client component, so
 * a visitor downloads one match rather than all of them.
 *
 * An upcoming match's result is in the payload because this demo has no server
 * to hold it back. The interface shows it only after full time.
 */

type ContestFile = Omit<FantasyContest, "rivals" | "best">;

/** Repeatable, so a rival fields the same team on every visit. */
function seededRandom(text: string): () => number {
  let state = 2166136261;
  for (let at = 0; at < text.length; at += 1) state = Math.imul(state ^ text.charCodeAt(at), 16777619);
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let value = Math.imul(state ^ (state >>> 15), 1 | state);
    value = (value + Math.imul(value ^ (value >>> 7), 61 | value)) ^ value;
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}

function withRivals(file: ContestFile): Omit<FantasyContest, "best"> {
  const index = indexPlayers(file.players);
  return {
    matchId: file.matchId, playedAt: file.playedAt, score: file.score, kits: file.kits, players: file.players,
    rivals: rivalRoster.map(({ name }) => {
      const random = seededRandom(`${file.matchId}:${name}`);
      const team = fillTeam(emptyTeam(formationOrder[Math.floor(random() * formationOrder.length)]), index, random);
      if (!team) throw new Error(`No legal fantasy team for ${name} in ${file.matchId}`);
      return { name, team };
    }),
  };
}

const contests = new Map((contestFiles as ContestFile[]).map((file) => [file.matchId, withRivals(file)]));

const complete = new Map<string, FantasyContest>();

/** The best team takes a moment to work out, so each match does it when first asked for. */
export function fantasyContestFor(match: Pick<SportMatch, "id">): FantasyContest | undefined {
  const contest = contests.get(match.id);
  if (contest && !complete.has(match.id)) complete.set(match.id, { ...contest, best: bestTeam(contest.players) });
  return complete.get(match.id);
}

export const fantasyRounds: FantasyRound[] = [...contests.values()].map((contest) => {
  const match = matchById(contest.matchId);
  if (!match) throw new Error(`Fantasy contest without a match: ${contest.matchId}`);
  const ranked = rankEntrants(contest.rivals, indexPlayers(contest.players));
  return { matchId: match.id, leagueId: match.leagueId, kickoff: match.kickoff, finished: match.status === "finished", scores: Object.fromEntries(ranked.map((entrant) => [entrant.name, entrant.points])) };
});
