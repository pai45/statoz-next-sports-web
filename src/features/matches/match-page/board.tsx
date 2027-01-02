"use client";

import dynamic from "next/dynamic";
import { useState } from "react";

import type { SportMatch } from "@/domain/matches";
import { isScoreline } from "@/domain/predictions";
import { RivalAvatar } from "@/features/leaderboard/components/rank-parts";
import type { LeaderboardEntry } from "@/features/leaderboard/types";
import { usePlayerStanding } from "@/features/profile/state/player-standing";
import { boardPlaceFor, predictionFor, usePredictions } from "@/features/predictions/state/prediction-store";

import { boardEntries } from "../match-board";
import type { MatchDetailData } from "../types";
import { Cover } from "./covers";
import type { YourMatch, YourQuiz } from "./your-match";
import s from "./match-page.module.css";

const RivalDossierOverlay = dynamic(() => import("@/features/profile/components/rival-dossier").then((file) => file.RivalDossierOverlay));

/**
 * One quiz's board, best first. A settled card is on it for good; a card in
 * play stands where it would finish if the match stopped now, the same place
 * the strip under the header gives.
 */
function useBoard(match: SportMatch, detail: MatchDetailData, entry: YourQuiz | undefined): LeaderboardEntry[] {
  const predictions = usePredictions();
  const { displayName } = usePlayerStanding();
  if (!entry) return [];
  const { quiz, state, good, answers } = entry;
  const board = boardEntries(detail.leaderboard[quiz.id] ?? [], quiz, predictionFor(predictions, match.id, quiz.id), displayName);
  if (state !== "playing") return board;
  const place = boardPlaceFor(match, quiz, good, answers.filter((answer) => answer.answer != null).length);
  const you: LeaderboardEntry = { rank: place.rank, name: displayName, score: place.points, movement: 0, isNew: false, isUser: true, xp: place.points, subtitle: `${good} CORRECT` };
  return [...board.slice(0, place.rank - 1), you, ...board.slice(place.rank - 1)].map((row, index) => ({ ...row, rank: index + 1 }));
}

/** The quizzes ranked on the match itself. Scoreline adds up every match, so its board is on the Leaderboard. */
const rankedHere = ({ quizzes }: YourMatch) => quizzes.filter(({ quiz }) => !isScoreline(quiz));

/** The quiz whose board a match leads with, if anyone is on it. */
export function boardQuiz(detail: MatchDetailData, yours: YourMatch): YourQuiz | undefined {
  const entry = yours.ranked ?? rankedHere(yours)[0];
  return entry && detail.leaderboard[entry.quiz.id]?.length ? entry : undefined;
}

/** The podium, and you under it when you are further down. */
export function TopThree({ match, detail, entry, onFullBoard }: { match: SportMatch; detail: MatchDetailData; entry: YourQuiz; onFullBoard: () => void }) {
  const { avatarSrc } = usePlayerStanding();
  const board = useBoard(match, detail, entry);
  const you = board.find((row) => row.isUser && row.rank > 3);
  return (
    <Cover sport={match.sport} tone="steel" title="Leaderboard" look={{ label: "full board", run: onFullBoard }}>
      <ol className={s.podium}>
        {board.slice(0, 3).map((row) => (
          <li key={row.name} data-you={row.isUser || undefined} data-place={row.rank}>
            <RivalAvatar name={row.name} src={row.isUser ? avatarSrc : undefined} size={row.rank === 1 ? 50 : 42} />
            <span>{row.isUser ? "You" : row.name}</span>
            <div><b>{row.rank}</b><em>{row.score}</em></div>
          </li>
        ))}
      </ol>
      {you ? <p className={s.yourRow}><b>{you.rank}</b><span>You</span><em>{you.score}</em></p> : null}
    </Cover>
  );
}

const outOfBoard: Partial<Record<YourQuiz["state"], string>> = {
  open: "Play to join",
  in: "You join when it ends",
  started: "Finish your card to join",
  ready: "Reveal your result to join",
};

export function FullBoard({ match, detail, yours }: { match: SportMatch; detail: MatchDetailData; yours: YourMatch }) {
  const quizzes = rankedHere(yours);
  const [quizId, setQuizId] = useState((yours.ranked ?? quizzes[0])?.quiz.id);
  const [rival, setRival] = useState<LeaderboardEntry | null>(null);
  const { avatarSrc } = usePlayerStanding();
  const entry = quizzes.find((item) => item.quiz.id === quizId);
  const board = useBoard(match, detail, entry);
  const you = board.find((row) => row.isUser);
  if (!entry) return <p className={s.quiet}>No board yet</p>;
  const missing = outOfBoard[entry.state];
  return (
    <div className={s.board}>
      {quizzes.length > 1 ? (
        <div className={s.switch} role="group" aria-label="Quiz">
          {quizzes.map(({ quiz }) => <button key={quiz.id} type="button" aria-pressed={quiz.id === quizId} onClick={() => setQuizId(quiz.id)}>{quiz.title.replace(/ Quiz$/, "")}</button>)}
        </div>
      ) : null}
      <ol className={s.top}>
        {board.map((row) => {
          const cells = <><b>{row.rank}</b><RivalAvatar name={row.name} src={row.isUser ? avatarSrc : undefined} size={40} /><span>{row.isUser ? "You" : row.name}</span><em>{row.score}</em></>;
          return <li key={row.name} data-you={row.isUser || undefined} data-place={row.rank}>{row.isUser ? <div>{cells}</div> : <button type="button" aria-label={`${row.rank}. ${row.name}, ${row.score} points. Open profile`} onClick={() => setRival(row)}>{cells}</button>}</li>;
        })}
      </ol>
      {!you && missing ? <p className={s.quiet}>{missing}</p> : null}
      {rival ? <RivalDossierOverlay name={rival.name} rank={rival.rank} board={entry.quiz.title} score={`${rival.score} points`} userRank={you?.rank} onClose={() => setRival(null)} /> : null}
    </div>
  );
}
