import type { MatchDetailScoreboard, SportMatch } from "@/domain/matches";

import { atLeast, atTheEnd, leader, markerFrom, yes, type BaseMoment, type Pair, type QuizMarker, type Rule, type Side } from "./marking";

/** Marks T20 quiz answers from the runs after every ball, the wickets, the sixes and the toss. */

type Moment = BaseMoment & {
  /** Runs so far, or null in the first innings, when there is nothing to compare. */
  chase: { ball: number; ahead: Side | null } | null;
  /** Runs at the end of six overs each, or at this ball of the chase if it has not got that far. */
  powerplay: Pair | null;
  powerplayDone: boolean;
  wickets: number | null;
  sixes: number | null;
  /** The best score by anyone who opened. */
  opener: number | null;
  /** Whether it took the last over to settle it. */
  lastOver: boolean | null;
};

const powerplayBalls = 36;
const ballsBeforeLastOver = 114;
/** The most a side can get from the last over without extras. */
const lastOverReach = 36;

const inningsScore = (score: SportMatch["homeScore"]) => {
  const parsed = /^(\d+)(?:\/(\d+))?/.exec(String(score ?? "").trim());
  return parsed ? { runs: Number(parsed[1]), wickets: Number(parsed[2] ?? 10) } : null;
};

/** The side the toss line names, by its full name or its short one. */
function tossWinner(match: SportMatch, scoreboard?: Partial<MatchDetailScoreboard>): Side | null {
  const line = scoreboard?.intel?.facts.find((fact) => fact.label === "TOSS")?.value.toLowerCase();
  if (!line) return null;
  const named = (side: Side) => [match[side].name, match[side].shortName].some((name) => line.startsWith(name.toLowerCase()));
  return named("home") === named("away") ? null : named("home") ? "home" : "away";
}

/** "2:15.3": the innings, and the over it happened in. */
export const ballStamp = (innings: number, ball: number) => `${innings}:${Math.floor((ball - 1) / 6)}.${((ball - 1) % 6) + 1}`;

/** Null until both sides have batted, unless the ball by ball is there to follow the first innings. */
export function cricketMarker(match: SportMatch, scoreboard?: Partial<MatchDetailScoreboard>): QuizMarker | null {
  if (match.status === "scheduled") return null;
  const over = match.status === "finished";
  const [first, second] = scoreboard?.worm?.innings ?? [];
  const home = inningsScore(match.homeScore), away = inningsScore(match.awayScore);
  if (!first && (!home || !away)) return null;

  const total = home && away ? { home: home.runs, away: away.runs } : null;
  const figure = (label: string) => { const row = scoreboard?.topStats?.find((stat) => stat.label === label); return row ? row.homeValue + row.awayValue : null; };
  const best = scoreboard?.innings?.length ? Math.max(...scoreboard.innings.flatMap((innings) => innings.batting.slice(0, 2).map((batter) => batter.runs))) : null;
  const pair = (one: number, two: number): Pair => (first.side === "home" ? { home: one, away: two } : { home: two, away: one });
  const sixAt = (innings: number, ball: number) => scoreboard?.runRate?.find((entry) => entry.innings === innings)?.points.slice(0, ball).filter((point) => point.boundary === 6).length ?? 0;
  const lost = (innings: typeof first, ball: number) => innings.wickets.filter((wicket) => wicket.ball <= ball).length;

  const moments: Moment[] = [];
  if (first) {
    first.runs.forEach((_, index) => moments.push({
      stamp: ballStamp(1, index + 1), over: false, chase: null, powerplay: null, powerplayDone: false, wickets: lost(first, index + 1), sixes: sixAt(1, index + 1), opener: null, lastOver: null,
    }));
    second?.runs.forEach((runs, index) => {
      const ball = index + 1, level = first.runs[Math.min(index, first.runs.length - 1)];
      const short = Math.min(ball, powerplayBalls);
      moments.push({
        stamp: ballStamp(2, ball), over: false, chase: { ball, ahead: leader(pair(level, runs)) },
        powerplay: pair(first.runs[Math.min(short, first.runs.length) - 1], second.runs[short - 1]), powerplayDone: ball >= powerplayBalls,
        wickets: lost(first, first.runs.length) + lost(second, ball), sixes: sixAt(1, first.runs.length) + sixAt(2, ball), opener: null, lastOver: null,
      });
    });
  }
  const now = moments[moments.length - 1];
  const needed = first && second ? first.runs[first.runs.length - 1] + 1 - (second.runs[ballsBeforeLastOver - 1] ?? 0) : null;
  moments.push({
    stamp: over ? "FT" : undefined, over,
    chase: over && total ? { ball: Infinity, ahead: leader(total) } : now?.chase ?? null,
    powerplay: now?.powerplay ?? null, powerplayDone: over || (now?.powerplayDone ?? false),
    wickets: home && away ? home.wickets + away.wickets : now?.wickets ?? null,
    // The published count has the sixes hit off no-balls, which the ball by ball leaves out.
    sixes: figure("Sixes") ?? now?.sixes ?? null,
    opener: best,
    lastOver: needed == null || !second ? null : second.runs.length > ballsBeforeLastOver ? needed > 0 && needed <= lastOverReach : over ? false : null,
  });

  const toss = tossWinner(match, scoreboard);
  const sides: Array<Side | null> = ["home", null, "away"];
  const basics: Record<string, Rule<Moment>> = {
    q1: { stands: () => (toss ? (toss === "home" ? 0 : 1) : null), fixed: () => true },
    q2: atLeast((moment) => moment.sixes, 13),
    q3: atTheEnd((moment) => (moment.chase ? sides.indexOf(moment.chase.ahead) : null)),
    q4: atLeast((moment) => moment.opener, 50),
  };
  const events: Record<string, Rule<Moment>> = {
    q1: { stands: (moment) => (moment.powerplay ? ["home", "away", null].indexOf(leader(moment.powerplay)) : null), fixed: (moment) => moment.powerplayDone },
    q2: atLeast((moment) => moment.wickets, 13),
    q3: { stands: (moment) => (moment.lastOver == null ? null : yes(moment.lastOver)), fixed: (moment) => moment.over || moment.lastOver != null },
  };
  return markerFrom(moments, (quizId, question) => (quizId === "events" ? events : basics)[question.id]);
}
