import type { SportMatch } from "@/domain/matches";
import { ScoreAnswer, isScoreQuestion, rewardFor, type PredictionQuiz, type QuizMarker, type UserPrediction } from "@/domain/predictions";
import { foundAlone } from "@/features/games/connections/engine/connections";
import { connectionsDayFor } from "@/features/games/connections/state/connections-store";
import { dailyQuizDayFor } from "@/features/games/daily-quiz/state/daily-quiz-store";
import { dailyStatusOn, type DailyRecords } from "@/features/games/daily/daily-status";
import { hashSeed, seededRandom } from "@/features/games/daily/seeded";
import { friendMarks, rightIn, secondsIn, type DuelResult } from "@/features/games/duel/engine/duel";
import { gridSize } from "@/features/games/football-bingo/constants";
import { gridDayFor } from "@/features/games/grid/state/grid-store";
import { maxAttempts } from "@/features/games/guess-player/constants";
import { archiveFor } from "@/features/games/guess-player/state/guess-player-store";
import { dailyRounds } from "@/features/games/higher-lower/constants";
import { higherLowerDayFor } from "@/features/games/higher-lower/state/higher-lower-store";
import type { GameId } from "@/features/games/types";
import { isWhoAreYaSport, maxGuesses } from "@/features/games/who-are-ya/constants";
import { whoAreYaDayFor } from "@/features/games/who-are-ya/state/who-are-ya-store";
import { questionKey, questionLabel, shortAnswer } from "@/features/matches/match-page/labels";
import type { CoinMark } from "@/features/matches/match-page/your-match";
import { shortTeamName } from "@/features/matches/short-names";
import { rivalDossier } from "@/features/profile/data/rival-dossier";
import { rivalCall } from "@/features/scoreline/field";
import { gameRegistry, sportForGame } from "@/mocks/games";
import { rivalSeedByName } from "@/mocks/leaderboard";

/*
 * Both sides of a duel. There is no server yet, so a friend from the list plays
 * as their profile says they would, and always the same way. Nothing here
 * looks at how a match ended, so what a friend answered cannot change with it.
 */

const friendOf = (name: string) => rivalDossier({ name, xp: rivalSeedByName(name)?.base ?? 2500 });

/* ---- A quiz of the day ---- */

export type Score = { /** More is better. */ points: number; /** Settles a level score: less is better. */ spent: number; /** As it is shown. */ said: string };

/** Guesses are counted the other way round: the fewer the better, and a miss is worth nothing. */
const inGuesses = (guesses: number | null): Score => (guesses === null ? { points: 0, spent: 0, said: "✕" } : { points: 100 - guesses, spent: 0, said: String(guesses) });
const counted = (points: number, spent = 0): Score => ({ points, spent, said: String(points) });

/** How you did, once the quiz is finished. */
export function yourScore(records: DailyRecords, game: GameId, day: string): Score | null {
  if (dailyStatusOn(records, game, day).state !== "done") return null;
  const sport = sportForGame(game);
  switch (gameRegistry[game].format) {
    case "daily-quiz": {
      const { answers } = dailyQuizDayFor(records.quiz, sport, day)!;
      return counted(rightIn(answers), secondsIn(answers));
    }
    case "higher-lower":
      return counted(higherLowerDayFor(records.higherLower, sport, day)!.calls.filter(Boolean).length);
    case "who-are-ya": {
      const played = isWhoAreYaSport(sport) ? whoAreYaDayFor(records.whoAreYa, sport, day) : null;
      return inGuesses(played?.status === "won" ? played.guessIds.length : null);
    }
    case "guess-player": {
      const played = sport === "football" || sport === "cricket" || sport === "basketball" ? archiveFor(records.guess, sport).resultsByDay[day] : undefined;
      return inGuesses(played?.status === "won" ? played.guessedPlayerIds.length : null);
    }
    case "connections": {
      const played = connectionsDayFor(records.connections, day)!;
      return counted(foundAlone(played).length, played.mistakes);
    }
    case "grid":
      return counted(Object.keys(gridDayFor(records.grid, day)!.cells).length);
    case "bingo": {
      const played = records.bingo!.progressByDay[day];
      return counted(played.solvedCellIds.length, played.elapsedSeconds);
    }
    default:
      return null;
  }
}

/** How a friend did on the same quiz. */
export function friendScore(name: string, game: GameId, day: string): Score {
  const sure = friendOf(name).predictionAccuracy / 100, random = seededRandom(`duel:v2:${name}:${game}:${day}`);
  const hits = (of: number, chance: number) => Array.from({ length: of }, () => random() < chance).filter(Boolean).length;
  const guesses = (most: number) => inGuesses(random() < (1 - sure) * 0.6 ? null : 1 + Math.min(most - 1, Math.floor((random() + random()) * 0.5 * (most + 1 - sure * 2))));
  switch (gameRegistry[game].format) {
    case "higher-lower": return counted(hits(dailyRounds, 0.4 + sure / 2));
    case "who-are-ya": return guesses(maxGuesses);
    case "guess-player": return guesses(maxAttempts);
    case "connections": { const found = hits(4, 0.35 + sure * 0.7); return counted(found, found === 4 ? Math.floor(random() * 4) : 4); }
    case "grid": return counted(hits(9, 0.2 + sure * 0.8));
    case "bingo": return counted(hits(gridSize * gridSize, 0.35 + sure * 0.75), 70 + Math.floor(random() * 110));
    default: { const marks = friendMarks(name, `${game}:${day}`); return { ...counted(rightIn(marks)), spent: secondsIn(marks) }; }
  }
}

/** The time it took only settles it where both sides have one. */
export const resultOfScores = (mine: Score, theirs: Score): DuelResult => {
  const ahead = mine.points - theirs.points || (mine.spent && theirs.spent ? theirs.spent - mine.spent : 0);
  return ahead > 0 ? "won" : ahead < 0 ? "lost" : "draw";
};

/** When a friend has played it: a few minutes after you asked. */
export const friendPlayedAt = (duel: { id: string; startedAt: number }) => duel.startedAt + 60_000 + (hashSeed(duel.id) % 240) * 1000;

/* ---- A match ---- */

export function friendAnswers(name: string, match: SportMatch, quiz: PredictionQuiz): Record<string, number> {
  const random = seededRandom(`duel:v2:${name}:${match.id}:${quiz.id}`);
  return Object.fromEntries(quiz.questions.map((question) => [question.id, isScoreQuestion(question) ? rivalCall(name, match.id) : Math.floor(random() * question.options.length)]));
}

export type DuelAnswer = { said: string; /** A score is set as figures. */ score?: [number, number]; mark: CoinMark; points: number };
export type DuelAsk = { id: string; glyph: string; label: string; mine: DuelAnswer | null; theirs: DuelAnswer };
export type MatchDuelSides = { asks: DuelAsk[]; mine: number; theirs: number };

/**
 * The same questions, yours and theirs. A right answer is worth what the
 * question is, and the exact score more than the right result; your boosts are
 * for your own XP and do not count against a friend.
 */
export function matchSides(name: string, match: SportMatch, quiz: PredictionQuiz, entry: UserPrediction | undefined, marker: QuizMarker | null): MatchDuelSides {
  const friend = friendAnswers(name, match, quiz), told = match.status !== "scheduled";
  const sideOf = (question: PredictionQuiz["questions"][number], picked: number | undefined): DuelAnswer | null => {
    if (picked == null) return null;
    const { mark } = told && marker && !question.forcedVoid ? marker.track(quiz.id, question, picked) : { mark: told ? "unknown" as const : "in" as const };
    const answer = shortAnswer(question, picked), team = [match.home, match.away].find(({ name }) => name === answer);
    return { said: team ? shortTeamName(match.sport, team) : answer, score: isScoreQuestion(question) ? [ScoreAnswer.decode(picked).home, ScoreAnswer.decode(picked).away] : undefined, mark, points: mark === "right" || mark === "on" ? rewardFor(question, picked, marker!.answer(quiz.id, question)) : 0 };
  };
  const asks = quiz.questions.map((question): DuelAsk => ({
    id: question.id, glyph: questionKey(match, quiz.id, question.id), label: questionLabel(question, match, quiz.id).replace("Who wins?", "Winner"),
    mine: sideOf(question, entry?.answers[question.id]), theirs: sideOf(question, friend[question.id])!,
  }));
  const sum = (side: "mine" | "theirs") => asks.reduce((total, ask) => total + (ask[side]?.points ?? 0), 0);
  return { asks, mine: sum("mine"), theirs: sum("theirs") };
}

export const resultOfPoints = (mine: number, theirs: number): DuelResult => (mine > theirs ? "won" : mine < theirs ? "lost" : "draw");

/** A quiz's name without the word it does not need: Scoreline, Match Events, Race. */
export const quizShort = (quiz: PredictionQuiz) => quiz.title.replace(/ Quiz$/, "");
