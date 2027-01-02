import type { SportMatch } from "@/domain/matches";
import {
  ScoreAnswer,
  basketballMarker,
  cricketMarker,
  footballMarker,
  footballRecord,
  otherDriver,
  pointOptions,
  quizMaxReward,
  raceMarker,
  type FootballRecord,
  type MatchPredictionLeaderboardEntry,
  type PredictionQuiz,
  type PredictionVoteBreakdown,
  type QuizMarker,
  type QuizQuestion,
} from "@/domain/predictions";

import { matchDetailRivals } from "../detail-rivals";
import { f1RaceReports } from "../details/f1";
import { espnScoreboardFor } from "../espn";
import { questionBackground, quizSeed } from "./football-bank";

/**
 * The prediction quiz sets behind every fixture's PREDICT tab.
 *
 * The app authors one quiz per fixture in its mock repository, with the
 * finished fixtures carrying real settled answers so the reveal cinematic has
 * something to reveal. This does the same, except that a finished fixture's
 * answers are read out of the match itself: its score, its log and its
 * published figures. Anything the match cannot decide is marked void, the app's own
 * escape hatch: it counts as settled so the quiz can be revealed, but scores
 * nothing either way.
 */

/* ---- Quiz sets ------------------------------------------------------------- */

function withMeta(
  base: Pick<PredictionQuiz, "matchId" | "questions">,
  meta: { id?: string; title: string; subtitle: string },
): PredictionQuiz {
  const quiz: PredictionQuiz = {
    id: meta.id ?? "main",
    matchId: base.matchId,
    title: meta.title,
    subtitle: meta.subtitle,
    questions: base.questions,
    entryFee: 0,
  };
  return {
    ...quiz,
    prizeLabel: `${quizMaxReward(quiz)} XP available`,
  };
}

function mcq(id: string, text: string, options: string[], reward: number): QuizQuestion {
  return { id, text, options, type: "multipleChoice", reward, backgroundAsset: questionBackground(id) };
}

/** Scoreline's one question. 50 XP a point: 150 for the exact score, 100 for the right result. */
const fullTimeScore: QuizQuestion = {
  id: "exact_score", text: "Predict the full-time score", options: [], type: "exactScore", reward: 150, backgroundAsset: questionBackground("exact_score"),
};

function footballQuizzes(match: SportMatch): PredictionQuiz[] {
  const home = match.home.name;
  const away = match.away.name;
  return [
    withMeta({ matchId: match.id, questions: [fullTimeScore] }, { title: "Scoreline", subtitle: "Call the full-time score" }),
    withMeta(
      {
        matchId: match.id,
        questions: [
          mcq("q1", `Who wins ${home} vs ${away}?`, [home, "Draw", away], 90),
          mcq("q2", "Which team scores first?", [home, away, "No goal"], 80),
          mcq("q3", "Will a red card be shown?", ["Yes", "No"], 60),
        ],
      },
      { id: "events", title: "Match Events Quiz", subtitle: "Winner, first goal, and discipline" },
    ),
  ];
}

function cricketQuizzes(match: SportMatch): PredictionQuiz[] {
  const home = match.home.shortName;
  const away = match.away.shortName;
  return [
    withMeta(
      {
        matchId: match.id,
        questions: [
          mcq("q1", "Who wins the toss?", [home, away], 50),
          mcq("q2", "Total sixes over/under 12.5?", ["Over 12.5", "Under 12.5"], 100),
          mcq("q3", `Who will win ${home} vs ${away}?`, [home, "Tie", away], 100),
          mcq("q4", "Will either opener score 50+?", ["Yes", "No"], 75),
        ],
      },
      { title: "Match Basics Quiz", subtitle: "Toss, sixes, and match winner" },
    ),
    withMeta(
      {
        matchId: match.id,
        questions: [
          mcq("q1", "Who has the higher powerplay score?", [home, away, "Tie"], 80),
          mcq("q2", "Total wickets over/under 12.5?", ["Over 12.5", "Under 12.5"], 70),
          mcq("q3", "Will the match be decided in the final over?", ["Yes", "No"], 60),
        ],
      },
      { id: "events", title: "Match Events Quiz", subtitle: "Powerplay, wickets, and final-over drama" },
    ),
  ];
}

function tennisQuizzes(match: SportMatch): PredictionQuiz[] {
  const home = match.home.name;
  const away = match.away.name;
  // Wimbledon and the ATP tour play best-of-five; the WTA tour best-of-three.
  const bestOfFive = match.leagueId !== "wta";
  return [
    withMeta(
      {
        matchId: match.id,
        questions: [
          mcq("q1", "Who will win the match?", [home, away], 100),
          mcq(
            "q2",
            "Total sets played?",
            bestOfFive ? ["3 sets", "4 sets", "5 sets"] : ["2 sets", "3 sets"],
            50,
          ),
          mcq("q3", "Will there be a tiebreak in the match?", ["Yes", "No"], 75),
        ],
      },
      { title: "Match Basics Quiz", subtitle: "Winner, sets, and tiebreaks" },
    ),
  ];
}

function basketballQuizzes(match: SportMatch): PredictionQuiz[] {
  const home = match.home.shortName;
  const away = match.away.shortName;
  return [
    withMeta(
      {
        matchId: match.id,
        questions: [
          mcq("q1", "Who will win the game?", [home, away], 100),
          mcq("q2", "Total points scored?", pointOptions(match), 90),
          mcq("q3", "Winning margin?", ["1 - 5", "6 - 10", "11 - 15", "16 or more"], 75),
        ],
      },
      { title: "Match Basics Quiz", subtitle: "Winner, total points, and margins" },
    ),
  ];
}

/** Four to choose from in each series, and everyone else. */
const raceFields: Record<string, string[]> = {
  f1: ["Kimi Antonelli", "Max Verstappen", "Lando Norris", "George Russell", otherDriver],
  indy: ["Álex Palou", "Kyle Kirkwood", "Christian Lundgaard", "Pato O'Ward", otherDriver],
};

function motorsportQuizzes(match: SportMatch): PredictionQuiz[] {
  return [
    withMeta(
      {
        matchId: match.id,
        questions: [
          mcq("q1", `Who will win the ${match.home.name}?`, raceFields[match.leagueId] ?? raceFields.f1, 100),
          mcq("pole_wins", "Will the driver on pole win?", ["Yes", "No"], 50),
        ],
      },
      { title: "Race Quiz", subtitle: "The winner, and whether pole pays off" },
    ),
    withMeta(
      {
        matchId: match.id,
        questions: [
          mcq("retirements", "How many cars retire?", ["0 - 1", "2 - 3", "4 - 5", "6 or more"], 75),
          mcq("winning_gap", "How big is the winning gap?", ["Under 5 seconds", "5 - 10 seconds", "10 - 20 seconds", "Over 20 seconds"], 75),
        ],
      },
      { id: "bonus", title: "Bonus Quiz", subtitle: "Retirements and the gap at the flag" },
    ),
  ];
}

const buildersBySport = {
  football: footballQuizzes,
  cricket: cricketQuizzes,
  tennis: tennisQuizzes,
  basketball: basketballQuizzes,
  motorsport: motorsportQuizzes,
};

/** The quiz sets for one fixture, with a finished fixture's answers filled in. */
export function quizzesForMatch(match: SportMatch): PredictionQuiz[] {
  const quizzes = buildersBySport[match.sport](match);
  if (match.status !== "finished") return quizzes;
  return quizzes.map((quiz) => ({
    ...quiz,
    questions: quiz.questions.map((question) => settleQuestion(question, quiz.id, match)),
  }));
}

export function quizForMatch(match: SportMatch, quizId: string): PredictionQuiz | undefined {
  return quizzesForMatch(match).find((quiz) => quiz.id === quizId);
}

/* ---- Settlement ------------------------------------------------------------ */

/** True/False questions answer 0 for True. */
function truth(value: boolean): number {
  return value ? 0 : 1;
}

function voided(question: QuizQuestion): QuizQuestion {
  return { ...question, forcedVoid: true };
}

function settled(question: QuizQuestion, optionIndex: number): QuizQuestion {
  return { ...question, settledOptionIndex: optionIndex };
}

function settleQuestion(question: QuizQuestion, quizId: string, match: SportMatch): QuizQuestion {
  const answer = resolve(question, quizId, match);
  if (answer == null) return voided(question);
  if (question.type === "exactScore") {
    const { home, away } = ScoreAnswer.decode(answer);
    return { ...question, settledHomeScore: home, settledAwayScore: away };
  }
  return settled(question, answer);
}

/** Whatever can mark this match's answers, live or finished. Null before there is anything to mark. */
export function quizMarkerFor(match: SportMatch): QuizMarker | null {
  switch (match.sport) {
    case "football": {
      const record = footballRecordFor(match);
      return record && footballMarker(record);
    }
    case "cricket":
      return cricketMarker(match, espnScoreboardFor(match));
    case "basketball":
      return basketballMarker(match, espnScoreboardFor(match));
    case "motorsport":
      return raceMarker(f1RaceReports.find((report) => report.id === match.id));
    case "tennis":
      return null;
  }
}

function resolve(question: QuizQuestion, quizId: string, match: SportMatch): number | null {
  return match.sport === "tennis" ? resolveTennis(question, match) : quizMarkerFor(match)?.answer(quizId, question) ?? null;
}

/** What happened in a football match, from its ESPN report where it has one. */
export function footballRecordFor(match: SportMatch): FootballRecord | null {
  return footballRecord(match, espnScoreboardFor(match));
}

function resolveTennis(question: QuizQuestion, match: SportMatch): number | null {
  const sets = match.tennisSets;
  if (!sets || sets.length === 0) return null;
  const homeSets = sets.filter((set) => set.homeScore > set.awayScore).length;
  const awaySets = sets.length - homeSets;
  switch (question.id) {
    case "q1":
      return homeSets > awaySets ? 0 : 1;
    case "q2": {
      // The option list starts at the shortest possible match for the format.
      const shortest = match.leagueId === "wta" ? 2 : 3;
      const index = sets.length - shortest;
      return index >= 0 ? index : null;
    }
    case "q3":
      return truth(sets.some((set) => Math.max(set.homeScore, set.awayScore) >= 7));
    default:
      return null;
  }
}

/* ---- The crowd ------------------------------------------------------------- */

/** How a hundred players spread over the scores, the home side first. What nobody is listed for, hardly anybody calls. */
const usualScores: [home: number, away: number, share: number][] = [
  [2, 1, 18], [1, 1, 16], [1, 0, 14], [2, 0, 11], [1, 2, 9], [3, 1, 8], [0, 1, 8], [0, 0, 7], [0, 2, 5], [3, 0, 5], [2, 2, 4], [3, 2, 2], [1, 3, 2], [0, 3, 1], [2, 3, 1],
];

/**
 * Aggregate votes for one question, seeded so the same question always shows
 * the same crowd. It never looks at the result: a score asked about before the
 * match must not stand out because it will come true.
 */
export function votesForQuestion(
  matchId: string,
  quizId: string,
  question: QuizQuestion,
): PredictionVoteBreakdown {
  const seed = quizSeed(`${matchId}:${quizId}:${question.id}`);
  const totals: Record<number, number> = {};

  if (question.type === "exactScore") {
    usualScores.forEach(([home, away, share], index) => {
      totals[ScoreAnswer.encode(home, away)] = share * 10 + ((seed + index * 23) % (share * 3));
    });
    return { questionId: question.id, totals };
  }

  question.options.forEach((_, index) => {
    totals[index] = 34 + ((seed + index * 29) % 96);
  });
  return { questionId: question.id, totals };
}

/* ---- The board ------------------------------------------------------------- */

/**
 * The rivals a match board fields, rotated by the fixture so each match and
 * quiz draws a different lineup from the shared roster.
 *
 * The app's roster carries the player as a permanent seed at index 0, which the
 * cubit then overwrites with their real result. The web has a real profile
 * instead, so this returns the rivals alone and the store splices the player in
 * once their card is settled — but the points curve is the app's, untouched.
 * Scoreline has a field of its own (src/features/scoreline/field.ts).
 */
export function matchBoardRivals(
  matchId: string,
  quizId: string,
  questionCount: number,
): MatchPredictionLeaderboardEntry[] {
  const seed = quizSeed(`${matchId}:${quizId}`);
  return Array.from({ length: 6 }, (_, index) => {
    const rival = matchDetailRivals[(seed + index * 5) % matchDetailRivals.length];
    // Index 0 is the player's slot in the app's field, so a rival at position
    // `index` here sits at `index + 1` on that curve.
    const slot = index + 1;
    const points = 620 - slot * 47 + ((seed + slot * 13) % 31);
    return {
      rank: slot,
      name: rival.name,
      points,
      // `boardPointsFor` read backwards, so nobody has more right for fewer points.
      correct: Math.min(questionCount, Math.max(0, Math.round(((points - questionCount * 6) * questionCount) / 620))),
      movement: rival.movement,
      badge: "badge" in rival ? rival.badge : undefined,
      isUser: false,
      isNew: "isNew" in rival ? rival.isNew === true : false,
    };
  });
}
