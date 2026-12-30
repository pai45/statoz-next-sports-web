"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useEffect, useState } from "react";

import type { FantasyContest, FantasyTeam } from "@/domain/fantasy";
import { armbandOf, fantasyEntryFee, fantasyPrizes, formationRows, indexPlayers, playerPoints, teamPoints, teamSize, withArmband } from "@/domain/fantasy";
import type { SportMatch } from "@/domain/matches";
import { ScoreAnswer, quizMaxReward, scorelineContestPrizes, settledAnswerFor, type PredictionQuiz, type QuizQuestion } from "@/domain/predictions";
import { useAuthSession } from "@/features/auth";
import { useEconomy } from "@/features/economy";
import { useFantasy } from "@/features/fantasy/state/fantasy-store";
import { resolveQuizHubVisual } from "@/features/predictions/hub-visual";
import { predictionFor, usePredictions } from "@/features/predictions/state/prediction-store";
import { useOpenQuiz } from "@/features/predictions/state/use-open-quiz";
import { matchDemoAnchor } from "@/mocks/matches/anchor";
import { useDemoNow } from "@/shared/hooks";

import type { MatchView } from "../stats-presentation";
import type { MatchDetailData } from "../types";
import { TopThree, boardQuiz } from "./board";
import { Board, Cover, Go, Medals, Oz, Prize, coverStyles as c } from "./covers";
import { picksFor } from "./match-picks";
import { css } from "./parts";
import t from "./picks.module.css";
import type { YourMatch, YourQuiz } from "./your-match";
import s from "./match-page.module.css";

/** Trading comes with its own sheets, so it is not downloaded with the page. */
const Picks = dynamic(() => import("./picks").then((file) => file.Picks));

type Props = { match: SportMatch; detail: MatchDetailData; yours: YourMatch; fantasy?: FantasyContest; toPicks?: boolean; onShow: (view: MatchView) => void };

/** Everything to play on one match, all on one page: the quizzes, fantasy in football, the picks and the board. */
export function PlayTab({ match, detail, yours, fantasy, toPicks, onShow }: Props) {
  const [notice, setNotice] = useState<string | null>(null);
  const open = useOpenQuiz(match, setNotice);
  // An old link to the picks lands on them.
  useEffect(() => {
    if (!toPicks) return;
    const timer = window.setTimeout(() => document.getElementById("match-picks")?.scrollIntoView({ block: "center" }), 400);
    return () => window.clearTimeout(timer);
  }, [toPicks]);
  // A quiz you missed is locked while the match is on: nothing to play and nothing to read, so no cover.
  const quizzes = yours.quizzes.filter((entry) => entry.state !== "missed" || match.status === "finished");
  const team = fantasyCover({ match, contest: fantasy });
  const ranked = match.status === "scheduled" ? undefined : boardQuiz(detail, yours);
  const covers = quizzes.length + (team ? 1 : 0) + (ranked ? 1 : 0);
  return (
    <>
      {covers ? (
        <div className={c.covers} data-four={covers === 4 || undefined}>
          {notice ? <p className={s.notice} role="status">{notice}</p> : null}
          {quizzes.map((entry) => <QuizCover key={entry.quiz.id} match={match} entry={entry} onOpen={() => open(entry.quiz.id)} />)}
          {team ? <FantasyCover match={match} contest={fantasy} onShow={onShow} /> : null}
          {ranked ? <TopThree match={match} detail={detail} entry={ranked} onFullBoard={() => onShow("tops")} /> : null}
        </div>
      ) : null}
      {picksFor(match).length ? <section id="match-picks" className={t.section}><h2 className={t.heading}>Picks</h2><Picks match={match} /></section> : null}
    </>
  );
}

/* ---- The two quizzes ------------------------------------------------------------ */

const isScore = (question: QuizQuestion) => question.type === "exactScore";
const nameOf = (quiz: PredictionQuiz) => quiz.title.replace(/ Quiz$/, "");

function QuizCover({ match, entry, onOpen }: { match: SportMatch; entry: YourQuiz; onOpen: () => void }) {
  const { quiz, state, answers, good, total } = entry;
  const { coins } = useEconomy();
  const guest = useAuthSession().status === "guest";
  const prediction = predictionFor(usePredictions(), match.id, quiz.id);
  const now = useDemoNow(matchDemoAnchor);
  const contest = quiz.entryFee > 0;
  const score = quiz.questions.find(isScore);
  const yourScore = score && prediction?.answers[score.id] != null ? ScoreAnswer.decode(prediction.answers[score.id]) : null;
  const result = score && match.status === "finished" ? settledAnswerFor(score) : null;
  const medals = score ? null : <Medals answers={answers} />;
  const base = { sport: match.sport, tone: contest ? "gold" : "violet", title: nameOf(quiz) } as const;

  if (state === "missed") {
    const final = result == null ? null : ScoreAnswer.decode(result);
    return (
      <Cover {...base} kind="shut" tag="Answers" look={{ label: "see the answers", run: onOpen }}>
        {score ? <Board match={match} look="final" home={final?.home ?? "–"} away={final?.away ?? "–"} label={final ? `Final score: ${final.home} – ${final.away}` : undefined} /> : medals}
      </Cover>
    );
  }

  if (state === "ready") {
    return (
      <Cover {...base} kind="ready" foot={<button type="button" className={c.play} onClick={onOpen}><Go>Reveal</Go></button>}>
        {score ? <Board match={match} look="sealed" home="?" away="?" /> : medals}
      </Cover>
    );
  }

  if (state === "playing" || state === "settled") {
    const how = state === "playing" ? "on track" : "right";
    return (
      <Cover {...base} kind={state === "playing" ? "live" : good > 0 ? "won" : "shut"} tag={<span role="img" aria-label={`${good} of ${total} ${how}`}>{good}/{total}</span>} look={{ label: "see how everyone answered", run: onOpen }}>
        {score ? <Board match={match} look="mine" mark={answers.find((answer) => answer.id === score.id)?.mark} home={yourScore?.home ?? "–"} away={yourScore?.away ?? "–"} label={yourScore ? `Your score: ${yourScore.home} – ${yourScore.away}` : undefined} /> : medals}
      </Cover>
    );
  }

  // A guest is asked to log in, not told they are short of coins.
  const visual = resolveQuizHubVisual(match, quiz, prediction, { coins: guest ? undefined : coins, now: now ?? Date.parse(matchDemoAnchor) });
  const entered = state === "in";
  return (
    <Cover {...base} kind={entered ? "won" : contest ? "price" : "open"} tag={entered ? "You’re in" : contest ? <><Oz />{quiz.entryFee}</> : "Free"} look={entered && !visual.blocked ? { label: "change your answers", run: onOpen } : undefined}
      foot={entered ? null : <>
        <Prize coins={contest ? scorelineContestPrizes[0] : undefined} xp={quizMaxReward(quiz)} />
        {visual.blocked ? <span className={c.blocked}>{visual.blockedMessage}</span> : <button type="button" className={c.play} onClick={onOpen}><Go>{state === "started" ? "Finish" : "Play"}</Go></button>}
      </>}>
      {score ? <Board match={match} look={yourScore ? "mine" : "empty"} home={yourScore?.home ?? "?"} away={yourScore?.away ?? "?"} label={yourScore ? `Your score: ${yourScore.home} – ${yourScore.away}` : undefined} /> : medals}
    </Cover>
  );
}

/* ---- Fantasy --------------------------------------------------------------------- */

const starters = [[50, 86], [14, 64], [38, 68], [62, 68], [86, 64], [24, 42], [50, 46], [76, 42], [18, 18], [50, 14], [82, 18]];
type Shirt = { x: number; y: number; side?: "home" | "away"; text?: string; star?: boolean };

/** A team in its own formation, keeper at the near end; a slot still to fill stays an outline. */
function teamShirts(team: FantasyTeam, dress: (slot: number) => Omit<Shirt, "x" | "y">): Shirt[] {
  const rows = formationRows(team.formation);
  return rows.flatMap((slots, line) => slots.map((slot, at) => ({ x: slots.length === 1 ? 50 : 14 + (72 / (slots.length - 1)) * at, y: 86 - (72 / (rows.length - 1)) * line, ...dress(slot) })));
}

function fantasyCover({ match, contest }: { match: SportMatch; contest?: FantasyContest }): boolean {
  return contest ? match.status !== "live" : match.sport === "football" && match.status === "scheduled";
}

function FantasyCover({ match, contest, onShow }: { match: SportMatch; contest?: FantasyContest; onShow: Props["onShow"] }) {
  const { entries } = useFantasy();
  const guest = useAuthSession().status === "guest";
  const entry = contest && !guest ? entries[match.id] : undefined;
  const over = match.status === "finished";
  const see = (label: string) => ({ label, run: () => onShow("fantasy") });

  if (contest && over) {
    const index = indexPlayers(contest.players);
    // Your team if you entered one, the best there was if not. Armbands count, so the shirts add up to the total.
    const shown = entry?.result && entry.team ? entry.team : contest.best;
    const points = shown.picks.map((id) => { const player = id ? index.get(id) : undefined; return player ? { player, points: withArmband(playerPoints(player), armbandOf(shown, player.id)) } : null; });
    const top = [...points].filter((row) => row != null).sort((a, b) => b.points - a.points)[0];
    const shirts = teamShirts(shown, (slot) => ({ side: points[slot]?.player.side, text: String(points[slot]?.points ?? ""), star: points[slot]?.player.id === top?.player.id }));
    return (
      <Cover sport={match.sport} tone="lime" title={entry?.result ? "Fantasy" : "Best XI"} kind={entry?.result ? "won" : "open"} tag={`${entry?.result ? entry.result.points : teamPoints(shown, index)} pts`}
        look={see(entry?.result ? "see your team" : "see the team")}>
        <Pitch shirts={shirts} kits={contest.kits} />
      </Cover>
    );
  }

  const picked = entry?.team ? teamSize : entry?.draft.picks.filter(Boolean).length ?? 0;
  const mine = picked ? entry?.team ?? entry?.draft : undefined;
  const players = contest && mine ? indexPlayers(contest.players) : undefined;
  const shirts = mine && players ? teamShirts(mine, (slot) => ({ side: players.get(mine.picks[slot] ?? "")?.side })) : starters.map(([x, y]): Shirt => ({ x, y }));
  return (
    <Cover sport={match.sport} tone="lime" title="Fantasy" kind={entry?.team ? "won" : contest ? "price" : "shut"} tag={entry?.team ? "You’re in" : contest ? <><Oz />{fantasyEntryFee}</> : "Soon"} look={entry?.team ? see("see your team") : undefined}
      foot={contest && !entry?.team ? <><Prize coins={fantasyPrizes[0]} /><Link className={c.play} href={`/matches/${match.id}/fantasy`}><Go>{picked ? `${picked}/${teamSize}` : `Pick ${teamSize}`}</Go></Link></> : null}>
      <Pitch shirts={shirts} kits={contest?.kits} />
    </Cover>
  );
}

function Pitch({ shirts, kits }: { shirts: Shirt[]; kits?: FantasyContest["kits"] }) {
  return (
    <div className={c.pitch} style={kits ? css({ "--h1": kits.home[0], "--h2": kits.home[1], "--a1": kits.away[0], "--a2": kits.away[1] }) : undefined} aria-hidden="true">
      <svg viewBox="0 0 100 60" preserveAspectRatio="none"><path d="M0 0H100V60H0ZM0 30H100M30 0V9H70V0M30 60V51H70V60M40 0V3.5H60V0M40 60V56.5H60V60" /><ellipse cx="50" cy="30" rx="11" ry="8" /></svg>
      {shirts.map((shirt, index) => (
        <span key={index} data-side={shirt.side} data-star={shirt.star || undefined} style={css({ "--x": shirt.x, "--y": shirt.y, "--i": index })}>
          <svg viewBox="0 0 24 22"><path d="M8 1 1 5l2.4 5L6 9v12h12V9l2.6 1L23 5l-7-4c-1 2-2.4 2.8-4 2.8S9 3 8 1Z" /></svg>
          {shirt.text ? <b>{shirt.text}</b> : null}
        </span>
      ))}
    </div>
  );
}
