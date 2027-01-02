import type { Sport } from "@/domain/sports";
import { quizName, quizzesFor } from "@/features/games/hub/rows";

import { fantasyLeagues } from "./fantasy-board";
import { leaderboardLeagues } from "./leagues";
import { leaderboardTypeOrder } from "./scoring";
import { scorelineBoards, type LeaderboardSelection } from "./selection";
import type { GameMode, LeaderboardType } from "./types";

/** One board of a sport: a league's, Scoreline's, a fantasy competition's or a quiz's. */
export type Board = { type: LeaderboardType; id: string; name: string };

export const boardTypeNames: Record<LeaderboardType, string> = { matches: "Matches", scoreline: "All matches", fantasy: "Fantasy", games: "Quiz" };

const quizBoardName = (game: GameMode) => (quizName(game) === quizName(game).toUpperCase() ? sentence(quizName(game)) : quizName(game));
/** "WHO ARE YA?" as "Who Are Ya?". Small words in the middle stay small. */
const sentence = (name: string) => name.toLowerCase().replace(/(^|\s)(?!(?:the|or)\s)(\S)/g, (_, gap: string, letter: string) => gap + letter.toUpperCase());

/** Every board a sport has, in the order the arrows go through them. */
export function boardsFor(sport: Sport): Board[] {
  const boards: Record<LeaderboardType, Omit<Board, "type">[]> = {
    matches: leaderboardLeagues[sport].map(({ id, label }) => ({ id, name: label })),
    scoreline: sport === "football" ? scorelineBoards.map(({ id, label }) => ({ id, name: label })) : [],
    fantasy: sport === "football" ? fantasyLeagues.map(({ id, label }) => ({ id, name: label })) : [],
    games: quizzesFor(sport).map((game) => ({ id: game, name: quizBoardName(game) })),
  };
  return leaderboardTypeOrder.flatMap((type) => boards[type].map((board) => ({ type, ...board })));
}

export const isOpen = (board: Board, { type, league, mode }: LeaderboardSelection) => board.type === type && board.id === (type === "games" ? mode : league);

/** The board to land on in another sport: the same one if it has it, or its first of that kind. */
export function boardIn(sport: Sport, from: Board): Board {
  const boards = boardsFor(sport);
  const alike = boards.filter((board) => board.type === from.type);
  return alike.find((board) => board.name === from.name) ?? alike[0] ?? boards[0];
}

/** What to change in the selection to open a board. */
export function openBoard({ type, id }: Board): Partial<LeaderboardSelection> {
  return type === "games" ? { type, mode: id as GameMode } : { type, league: id };
}

/** The boards on either side of the open one. The last leads on to the first. */
export function neighbours(selection: LeaderboardSelection): { boards: Board[]; current: Board; previous: Board; next: Board } {
  const boards = boardsFor(selection.sport);
  const at = Math.max(0, boards.findIndex((board) => isOpen(board, selection)));
  return { boards, current: boards[at], previous: boards.at(at - 1)!, next: boards[(at + 1) % boards.length] };
}
