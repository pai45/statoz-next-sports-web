"use client";

import { GroupsIcon } from "@statoz/design-system/web";
import { dayKeyFor, parseDayKey, todayKey } from "@/features/games/daily/day";
import { GameScene } from "@/features/games/components/game-scenes";
import { useQuizHistory } from "@/features/games/history/use-quiz-history";
import type { QuizPlay } from "@/features/games/history/quiz-history";
import { labelFor } from "@/features/matches/components/sport-hub-tabs";
import { Section } from "@/features/matches/match-page/parts";
import { Key } from "@/shared/ui";

import { useIsHydrated } from "../state/profile-identity";
import { Days } from "./days";
import { Lights, Ticket, Who } from "./ticket";
import s from "./history.module.css";

const sportName = (sport: QuizPlay["sport"]) => (sport === "motorsport" ? "F1" : labelFor(sport));

export function Quizzes() {
  const hydrated = useIsHydrated();
  const plays = useQuizHistory();
  if (!hydrated) return null;
  return (
    <div className={s.layout} data-alone={plays.length ? undefined : true}>
      {plays.length ? <Weeks plays={plays} /> : null}
      <div className={s.list}>
        {plays.length ? <Days items={plays} dayOf={({ dayKey }) => dayKey}>{(play) => <QuizPlayed key={play.id} play={play} />}</Days> : <div className={s.nothing}><p>Finish a quiz and it shows up here</p><Key href="/quiz">Play today’s quiz</Key></div>}
      </div>
    </div>
  );
}

const weeks = 4, letters = ["M", "T", "W", "T", "F", "S", "S"];

/** The last four weeks, a square a day: the more quizzes that day, the brighter it is. */
function Weeks({ plays }: { plays: readonly QuizPlay[] }) {
  const today = todayKey(), now = parseDayKey(today) ?? new Date(), past = (now.getDay() + 6) % 7;
  const quizzes = plays.filter(({ game }) => game !== "duel"), solved = quizzes.filter(({ tone }) => tone === "hit").length;
  const days = Array.from({ length: weeks * 7 }, (_, i) => dayKeyFor(new Date(now.getFullYear(), now.getMonth(), now.getDate() - past - (weeks - 1) * 7 + i)));
  const count = (day: string) => plays.filter(({ dayKey }) => dayKey === day).length, played = days.filter(count).length;
  return (
    <div className={s.graph}>
      <Section title="Last 4 weeks" end={<p className={s.says}><span>{quizzes.length ? <><b>{solved}</b> of {quizzes.length} solved</> : <><b>{played}</b> {played === 1 ? "day" : "days"} played</>}</span></p>}>
        <div className={s.weeks} role="img" aria-label={`You played on ${played} ${played === 1 ? "day" : "days"} of the last four weeks`}>
          {letters.map((letter, i) => <small key={i}>{letter}</small>)}
          {days.map((day) => <i key={day} data-n={Math.min(3, count(day))} data-today={day === today || undefined} data-ahead={day > today || undefined} />)}
        </div>
      </Section>
    </div>
  );
}

/** "4/5" can be told in lights; anything else is said as it is. */
const outOf = (score: string) => { const [, right, of] = /^(\d)\/(\d)$/.exec(score) ?? []; return of ? { right: Number(right), of: Number(of) } : null; };

function QuizPlayed({ play }: { play: QuizPlay }) {
  const count = play.game === "duel" ? null : outOf(play.score);
  const perfect = count !== null && count.right === count.of;
  const won = play.game === "duel" && play.tone ? { hit: "Won", miss: "Lost" }[play.tone] : null;
  // "Solved · 1 miss": how it ended, and the rest under it.
  const [said, more] = play.score.split(" · ");
  return (
    <Ticket kind={perfect ? "perfect" : "done"} wash={["#35598a"]} href={play.href} label={`${play.name}, see the result`}
      stub={count ? <><Lights marks={Array.from({ length: count.of }, (_, index) => (index < count.right ? "right" : "wrong"))} label={`${count.right} of ${count.of} right`} /><small>{play.score.replace("/", " of ")}</small></> : <><b data-tone={play.tone}>{won ? `${won} ` : ""}{said}</b>{more ? <small>{more}</small> : null}</>}>
      <Who name={play.name} picture={play.game === "duel" ? <GroupsIcon size={32} /> : <span className={s.scene}><GameScene game={play.game} animate={false} /></span>}>{play.opponent ? `v ${play.opponent}` : sportName(play.sport)}</Who>
    </Ticket>
  );
}
