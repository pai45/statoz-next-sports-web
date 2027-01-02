import type { FantasyRound } from "@/domain/fantasy";
import { ScoreAnswer, scorelinePoints } from "@/domain/predictions";
import { seededRandom } from "@/features/games/daily/seeded";
import { rivalRoster } from "@/mocks/leaderboard";
import { sportFixtures } from "@/mocks/matches";

import { scoreCall } from "./calls";

/** Goals as they usually come. */
const goals = [0, 0, 1, 1, 1, 2, 2, 3];

/**
 * What a rival called. There is no server yet, so it is made up, always the
 * same way and never with a look at how the match ended. Their duels and the
 * Scoreline board both read it here, so a rival has only one call on a match.
 */
export function rivalCall(name: string, matchId: string): number {
  const random = seededRandom(`duel:v2:${name}:${matchId}:main`);
  const side = () => goals[Math.floor(random() * goals.length)];
  return ScoreAnswer.encode(side(), side());
}

/** What every rival got from each finished match, for the board to add up. */
export const scorelineRounds: readonly FantasyRound[] = sportFixtures.flatMap((match) => {
  const call = match.status === "finished" ? scoreCall(match, undefined) : null;
  if (call?.score == null) return [];
  const { score } = call;
  return [{
    matchId: match.id, leagueId: match.leagueId, kickoff: match.kickoff, finished: true,
    scores: Object.fromEntries(rivalRoster.map(({ name }) => [name, scorelinePoints(rivalCall(name, match.id), score)])),
  }];
});
