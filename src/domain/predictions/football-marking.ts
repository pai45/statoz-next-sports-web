import type { MatchDetailScoreboard, MatchDetailStat, SportMatch } from "@/domain/matches";

import { atLeast, atTheEnd, buckets, leader, markerFrom, none, sum, yes, type AnswerTrack, type Pair, type QuizMarker, type Rule as AnyRule, type Side } from "./marking";
import { ScoreAnswer, type QuizQuestion } from "./quiz";

/** Marks football quiz answers from the goals, the cards and the published figures. */

type LogEvent = { side: Side; kind: "goal" | "yellow" | "red"; minute: number; stamp: string };
type Figure = "possession" | "shots" | "onTarget" | "corners" | "fouls" | "yellow" | "red";

export type FootballRecord = {
  finished: boolean;
  minute: number;
  score: Pair;
  /** Goals and cards in order, or null when the log does not add up to the score. */
  log: LogEvent[] | null;
  /** Whether the first half is over, and so its score is known. */
  half: boolean;
  figures: Partial<Record<Figure, Pair>>;
};

const figureLabels: Record<Figure, string> = {
  possession: "Ball possession",
  shots: "Total shots",
  onTarget: "Shots on target",
  corners: "Corners",
  fouls: "Fouls committed",
  yellow: "Yellow cards",
  red: "Red cards",
};

/** Null until both sides have a score, which is when there is something to mark. */
export function footballRecord(match: SportMatch, scoreboard?: Partial<MatchDetailScoreboard>): FootballRecord | null {
  const score = { home: Number(match.homeScore), away: Number(match.awayScore) };
  if (match.homeScore == null || match.awayScore == null || !Number.isFinite(score.home) || !Number.isFinite(score.away)) return null;
  const finished = match.status === "finished";
  const timeline = scoreboard?.timeline ?? [];
  const log = timeline.flatMap((event): LogEvent[] =>
    !event.marker && event.side && (event.type === "goal" || event.type === "yellow" || event.type === "red")
      ? [{ side: event.side, kind: event.type, minute: Number.parseInt(event.minute, 10), stamp: event.minute }]
      : []);
  const logged = (side: Side) => log.filter((event) => event.kind === "goal" && event.side === side).length;
  const rows = (scoreboard?.statGroups ?? []).flatMap((group) => group.stats);
  const figures: FootballRecord["figures"] = {};
  for (const [key, label] of Object.entries(figureLabels) as Array<[Figure, string]>) {
    const row: MatchDetailStat | undefined = rows.find((entry) => entry.label === label);
    if (row) figures[key] = { home: row.homeValue, away: row.awayValue };
  }
  return {
    finished,
    minute: match.liveMinute ?? (finished ? 90 : 0),
    score,
    log: timeline.length > 0 && logged("home") === score.home && logged("away") === score.away ? log : null,
    half: finished || timeline.some((event) => event.marker && event.label === "Half time"),
    figures,
  };
}

/* ---- The match, moment by moment ------------------------------------------- */

/** The match as it stood after one event. `now` is the last of them. */
type Moment = {
  stamp?: string;
  now: boolean;
  over: boolean;
  half: boolean;
  minute: number;
  goals: Pair;
  /** Null when no goal has gone in; undefined when nobody logged the goals. */
  first: LogEvent | null | undefined;
  halfGoals: Pair | undefined;
  cards: Record<"yellow" | "red", Pair | undefined>;
  figures: FootballRecord["figures"];
};

const count = (events: LogEvent[], kind: LogEvent["kind"]): Pair => ({
  home: events.filter((event) => event.kind === kind && event.side === "home").length,
  away: events.filter((event) => event.kind === kind && event.side === "away").length,
});

function momentsOf(record: FootballRecord): Moment[] {
  const { log, figures } = record;
  // The published totals are the official ones: a log that disagrees with them cannot time the cards.
  const logged = (kind: "yellow" | "red") => {
    const official = figures[kind], seen = log && count(log, kind);
    return seen != null && (!official || (official.home === seen.home && official.away === seen.away));
  };
  const timed = { yellow: logged("yellow"), red: logged("red") };
  const after = (events: LogEvent[] | null, over: Partial<Moment>): Moment => ({
    now: false,
    over: false,
    half: false,
    minute: 0,
    goals: events ? count(events, "goal") : record.score,
    first: events ? events.find((event) => event.kind === "goal") ?? null : undefined,
    halfGoals: events ? count(events.filter((event) => event.minute <= 45), "goal") : undefined,
    cards: {
      yellow: events && timed.yellow ? count(events, "yellow") : undefined,
      red: events && timed.red ? count(events, "red") : undefined,
    },
    figures: {},
    ...over,
  });
  const last = after(log, {
    stamp: record.finished ? "FT" : undefined, now: true, over: record.finished, half: record.half, minute: record.minute, figures,
  });
  last.cards = { yellow: figures.yellow ?? last.cards.yellow, red: figures.red ?? last.cards.red };
  if (!log) return [last];
  const steps = log.map((event, index) => after(log.slice(0, index + 1), { stamp: event.stamp, half: event.minute > 45 }));
  const secondHalf = log.findIndex((event) => event.minute > 45);
  if (record.half) steps.splice(secondHalf < 0 ? log.length : secondHalf, 0, after(log.filter((event) => event.minute <= 45), { stamp: "HT", half: true }));
  return [...steps, last];
}

/* ---- The rules --------------------------------------------------------------- */

type Rule = AnyRule<Moment>;

const result = (options: Array<Side | null>): Rule => atTheEnd((moment) => options.indexOf(leader(moment.goals)));
const firstGoalTeam: Rule = {
  stands: ({ first }) => (first === undefined ? null : first ? (first.side === "home" ? 0 : 1) : 2),
  fixed: (moment) => moment.over || moment.first != null,
};

const windowEnds = [15, 30, 45, 60, 75, Infinity];
const goals = (moment: Moment) => sum(moment.goals);
const corners = (moment: Moment) => sum(moment.figures.corners);
const yellows = (moment: Moment) => sum(moment.cards.yellow);
const reds = (moment: Moment) => sum(moment.cards.red);

const eventRules: Record<string, Rule> = {
  q1: result(["home", null, "away"]),
  q2: firstGoalTeam,
  q3: atLeast(reds, 1),
};

const bankRules: Record<string, Rule> = {
  exact_score: {
    stands: (moment) => ScoreAnswer.encode(moment.goals.home, moment.goals.away),
    fixed: (moment) => moment.over,
    open: (moment, answer) => {
      const called = ScoreAnswer.decode(answer);
      return called.home >= moment.goals.home && called.away >= moment.goals.away;
    },
  },
  match_result_mcq: result(["home", "away", null]),
  match_ends_in_draw: atTheEnd((moment) => yes(leader(moment.goals) === null)),
  team_wins_match: atTheEnd((moment) => yes(leader(moment.goals) === "home")),
  match_three_or_more_goals: atLeast(goals, 3),
  total_goals_range_mcq: buckets(goals, [1, 3, 5]),
  both_teams_to_score: atLeast((moment) => Math.min(moment.goals.home, moment.goals.away), 1),
  team_goals_range_mcq: buckets((moment) => moment.goals.home, [0, 1, 2]),
  team_scores_two_plus: atLeast((moment) => moment.goals.away, 2),
  team_clean_sheet: none((moment) => moment.goals.away),
  first_scorer_wins: atTheEnd((moment) => (moment.first === undefined ? null : yes(moment.first != null && leader(moment.goals) === moment.first.side))),
  first_goal_team_mcq: firstGoalTeam,
  first_goal_window_mcq: {
    stands: ({ first }) => (first === undefined ? null : first ? windowEnds.findIndex((end) => first.minute <= end) : windowEnds.length),
    fixed: (moment) => moment.over || moment.first != null,
    open: (moment, answer) => moment.first != null || !moment.now || (windowEnds[answer] ?? Infinity) >= moment.minute,
  },
  first_goal_before_30: {
    stands: ({ first }) => (first === undefined ? null : yes(first != null && first.minute < 30)),
    fixed: (moment) => moment.over || moment.first != null || moment.half || (moment.now && moment.minute >= 30),
  },
  halftime_leader_mcq: {
    stands: ({ halfGoals }) => (halfGoals ? ["home", "away", null].indexOf(leader(halfGoals)) : null),
    fixed: (moment) => moment.over || moment.half,
  },
  halftime_leader_wins: {
    stands: ({ halfGoals, goals: now }) => (halfGoals ? yes(leader(halfGoals) !== null && leader(halfGoals) === leader(now)) : null),
    fixed: (moment) => moment.over || (moment.half && moment.halfGoals != null && leader(moment.halfGoals) === null),
  },
  match_has_red_card: atLeast(reds, 1),
  team_red_card_a: atLeast((moment) => moment.cards.red?.home ?? null, 1),
  team_red_card_b: atLeast((moment) => moment.cards.red?.away ?? null, 1),
  team_yellow_card_a: atLeast((moment) => moment.cards.yellow?.home ?? null, 1),
  team_yellow_card_b: atLeast((moment) => moment.cards.yellow?.away ?? null, 1),
  match_over_4_yellow_cards: atLeast(yellows, 4),
  total_yellow_cards_range_mcq: buckets(yellows, [2, 4, 6]),
  total_cards_range_mcq: buckets((moment) => { const y = yellows(moment), r = reds(moment); return y == null || r == null ? null : y + r; }, [3, 5, 7]),
  match_over_8_corners: atLeast(corners, 9),
  total_corners_range_mcq: buckets(corners, [5, 9, 13]),
  team_five_plus_corners: atLeast((moment) => moment.figures.corners?.home ?? null, 5),
  team_corners_range_mcq: buckets((moment) => moment.figures.corners?.home ?? null, [2, 5, 8]),
  team_shots_range_mcq: buckets((moment) => moment.figures.shots?.home ?? null, [4, 9, 14]),
  team_five_plus_shots_on_target: atLeast((moment) => moment.figures.onTarget?.away ?? null, 5),
  team_ten_plus_fouls: atLeast((moment) => moment.figures.fouls?.home ?? null, 10),
  team_possession_over_60: atTheEnd((moment) => (moment.figures.possession ? yes(moment.figures.possession.home > 60) : null)),
};

const rulesFor = (quizId: string) => (quizId === "events" ? eventRules : bankRules);

/* ---- What the app asks --------------------------------------------------------- */

export const footballMarker = (record: FootballRecord): QuizMarker => markerFrom(momentsOf(record), (quizId, question) => rulesFor(quizId)[question.id]);

type Asked = Pick<QuizQuestion, "id">;
export const footballAnswer = (record: FootballRecord, quizId: string, question: Asked) => footballMarker(record).answer(quizId, question as QuizQuestion);
export const trackFootballAnswer = (record: FootballRecord, quizId: string, question: Asked, answer: number): AnswerTrack => footballMarker(record).track(quizId, question as QuizQuestion, answer);
