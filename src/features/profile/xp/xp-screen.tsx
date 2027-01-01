"use client";

import { useMemo, useState, type CSSProperties } from "react";

import { AuthBoundary } from "@/features/auth";
import { levelProgress } from "@/domain/progression";
import { parseDayKey, todayKey, dayKeyFor } from "@/features/games/daily/day";
import { mostXp } from "@/features/games/daily/daily-xp";
import { useDayKey } from "@/features/games/daily/use-countdown";
import { GameScene } from "@/features/games/components/game-scenes";
import { quizTitle } from "@/features/games/hub/rows";
import { TeamBadge } from "@/features/matches/components/team-badge";
import { quizMaxReward } from "@/domain/predictions";
import { Bust } from "@/features/shop/components/spotlight";
import { useWorn } from "@/features/shop/hooks/use-worn";
import { gameRegistry } from "@/mocks/games";
import { Head, Page, Row, SmallKey, Title } from "@/shared/ui";
import { publicAsset } from "@/shared/config";
import { formatInt } from "@/shared/utils";

import { LevelHex } from "../components/stage";
import { levelRewards } from "../data/levels";
import { matchName } from "../history/record";
import { takeReward } from "../state/level-rewards";
import { useNextMatch, useNextQuiz } from "../state/next-up";
import { useIsHydrated, useProfileIdentity } from "../state/profile-identity";
import { useKeepXpDays, useXpDays, useXpGains } from "../state/xp-days";
import { xpOn, type Paid, type XpGain, type XpKind } from "../state/xp-gains";
import { Floodlight, LevelSign, lampsLit, striking } from "./tower";
import s from "./xp.module.css";

/**
 * XP: the floodlight of your level, what to play to light the next lamps, and
 * where the light came from. Everything on it is what you really earned.
 */
export function XpScreen() {
  return (
    <AuthBoundary intent="see your XP" message="Log in to see your level and your XP" returnTo="/profile/xp">
      <Xp />
    </AuthBoundary>
  );
}

function Xp() {
  const hydrated = useIsHydrated();
  const gains = useXpGains();
  const { paid } = useXpDays();
  useKeepXpDays(gains, hydrated);
  const { primarySport } = useProfileIdentity();
  const total = gains.reduce((sum, { xp }) => sum + xp, 0);

  return (
    <Page wide scene={{ picture: publicAsset(`/assets/backgrounds/hub/${primarySport ?? "football"}-wide.svg`), right: "#9254ff" }}>
      <Head title="XP" back="/profile" backLabel="Back to your profile" />
      {hydrated ? (
        <div className={s.layout}>
          <Level total={total} />
          <div className={s.side}>
            <Ways first={total === 0} />
            <Road total={total} />
            {total ? <><Week gains={gains} paid={paid} /><AllTime gains={gains} total={total} /></> : null}
          </div>
        </div>
      ) : <div className={s.blank} />}
    </Page>
  );
}

/** Pressed, it strikes its lamps again. */
function Level({ total }: { total: number }) {
  const { level, fraction, toNextLevel } = levelProgress(total);
  const [run, setRun] = useState(0);
  const lit = lampsLit(fraction), words = `${formatInt(toNextLevel)} XP to level ${level + 1}`;
  return (
    <button type="button" className={s.level} aria-label={`Level ${level}, ${words}`} onClick={() => setRun(run + 1)}>
      <span className={s.scale}>
        <Floodlight key={run} id="xp-light" w={358} h={360} top={8} foot={330} beam={lit ? 0.45 + lit / 72 : 0} lamps={striking(lit)} />
        <span className={s.signAt}><LevelSign level={level} width={104} /></span>
      </span>
      <span className={s.words}>{words}</span>
    </button>
  );
}

/* ---- What to play ---- */

function Ways({ first }: { first: boolean }) {
  const next = useNextMatch(), quiz = useNextQuiz();
  if (!next && !quiz) return null;
  return (
    <section>
      <Title>{first ? "Start here" : "Play for XP"}</Title>
      <ul className={s.ways}>
        {next ? (
          <Row mark={next.match.sport === "motorsport" ? <TeamBadge team={next.match.home} size={42} /> : <><TeamBadge team={next.match.home} size={38} /><TeamBadge team={next.match.away} size={38} /></>}
            title={matchName(next.match)} note={<b className={s.xp}>up to {quizMaxReward(next.quiz)} XP</b>}
            end={<SmallKey href={`/matches/${next.match.id}/predict/${next.quiz.id}`} label={`Predict ${matchName(next.match)}`}>Predict</SmallKey>} />
        ) : null}
        {quiz ? (
          <Row mark={<span className={s.quiz}><GameScene game={quiz.game} animate={false} /></span>} title={quizTitle(quiz.game)} note={<b className={s.xp}>up to {mostXp(quiz.game)} XP</b>}
            end={<SmallKey href={gameRegistry[quiz.game].href} label={`${quiz.started ? "Finish" : "Play"} ${quizTitle(quiz.game)}`}>{quiz.started ? "Finish" : "Play"}</SmallKey>} />
        ) : null}
      </ul>
    </section>
  );
}

/* ---- What levels give ---- */

/** The way up, with what stands beside it. What is reached can be taken from here at any time. */
function Road({ total }: { total: number }) {
  const { level, toNextLevel } = levelProgress(total), { levelsTaken } = useProfileIdentity(), worn = useWorn();
  const left = (to: number) => (to === level + 1 ? `${formatInt(toNextLevel)} XP to go` : `${to - level} levels to go`);
  const reached = levelRewards.filter((reward) => reward.level <= level).length;
  return (
    <section>
      <Title>What levels give you</Title>
      <ol className={s.road} style={{ "--way": `${(100 * Math.max(0, reached - 0.5)) / levelRewards.length}%` } as CSSProperties}>
        {levelRewards.map((reward) => {
          const have = reward.level <= level, done = reward.kind === "coins" ? levelsTaken.includes(reward.level) : worn.frame === reward.frameId;
          return (
            <li key={reward.level} data-have={have || undefined}>
              <LevelHex level={reward.level} size={32} off={!have} />
              {/* eslint-disable-next-line @next/next/no-img-element -- already at the size it is shown */}
              <span className={s.gift}>{reward.kind === "frame" ? <Bust avatarId={worn.avatar} frameId={reward.frameId} /> : <img src={publicAsset("/assets/profile/coins/rookie.webp")} alt="" width="66" height="60" />}</span>
              <span><strong>{reward.name}</strong>{have ? done ? <small data-done>{reward.kind === "coins" ? "Taken" : "On you"}</small> : null : <small>{left(reward.level)}</small>}</span>
              {have && !done ? <SmallKey gold={reward.kind === "coins"} label={`${reward.kind === "coins" ? "Take" : "Wear"} the ${reward.name}`} onPress={() => takeReward(reward)}>{reward.kind === "coins" ? "Take" : "Wear"}</SmallKey> : null}
            </li>
          );
        })}
      </ol>
    </section>
  );
}

/* ---- The last seven days ---- */

const weekday = new Intl.DateTimeFormat("en-GB", { weekday: "short" });
const perBrick = [5, 10, 25, 50, 100, 250, 500, 1000];

function Week({ gains, paid }: { gains: XpGain[]; paid: Paid }) {
  const today = useDayKey() ?? todayKey();
  const days = useMemo(() => Array.from({ length: 7 }, (_, index) => {
    const date = parseDayKey(today)!;
    date.setDate(date.getDate() - 6 + index);
    const from = xpOn(gains, paid, dayKeyFor(date));
    return { key: dayKeyFor(date), name: index === 6 ? "Today" : weekday.format(date), from, sum: from.reduce((sum, { xp }) => sum + xp, 0) };
  }), [gains, paid, today]);
  const [chosen, choose] = useState<string | null>(null);
  const best = Math.max(...days.map(({ sum }) => sum)), total = days.reduce((sum, day) => sum + day.sum, 0);
  // The day asked for, or the latest one with something on it.
  const open = days.find(({ key }) => key === chosen) ?? days.findLast(({ sum }) => sum) ?? days[6];
  const brick = perBrick.find((one) => best / one <= 9) ?? best / 9;
  if (!total) return null;
  return (
    <section>
      <Title end={<b className={s.xp}>{formatInt(total)} XP</b>}>Last 7 days</Title>
      <div className={s.week}>
        <div className={s.days} role="group" aria-label="XP a day">
          {days.map((day) => (
            <button key={day.key} type="button" aria-pressed={day === open} aria-label={`${day.name}, ${day.sum} XP`} onClick={() => choose(day.key)}>
              {day.sum ? <b>{formatInt(day.sum)}</b> : null}
              {Array.from({ length: Math.ceil(day.sum / brick) || 1 }, (_, index) => <i key={index} data-full={day.sum ? true : undefined} />)}
              <span>{day.name}</span>
            </button>
          ))}
        </div>
        <ul className={s.from} role="status">
          {open.from.length ? open.from.map(({ id, name, note, xp }) => <li key={id}><span>{name}{note ? <small>{note}</small> : null}</span><b className={s.xp}>+{xp}</b></li>) : <li><span>Nothing played</span></li>}
        </ul>
      </div>
    </section>
  );
}

/* ---- All of it ---- */

const kinds: { kind: XpKind; name: string; color: string }[] = [
  { kind: "predictions", name: "Predictions", color: "#b893ff" }, { kind: "quizzes", name: "Quizzes", color: "#7b47e6" },
  { kind: "fantasy", name: "Fantasy", color: "#e7daff" }, { kind: "duels", name: "Duels", color: "#5c6fd6" }, { kind: "cards", name: "Cards", color: "#8fa3c9" },
];

function AllTime({ gains, total }: { gains: XpGain[]; total: number }) {
  const parts = kinds.map((part) => ({ ...part, xp: gains.filter(({ kind }) => kind === part.kind).reduce((sum, { xp }) => sum + xp, 0) })).filter(({ xp }) => xp);
  return (
    <section>
      <Title end={<b className={s.xp}>{formatInt(total)} XP</b>}>All time</Title>
      <div className={s.split} aria-hidden>{parts.map(({ kind, xp, color }) => <i key={kind} style={{ flexGrow: xp, background: color }} />)}</div>
      <ul className={s.parts}>{parts.map(({ kind, name, xp, color }) => <li key={kind}><b>{formatInt(xp)}</b><span><i style={{ background: color }} aria-hidden />{name}</span></li>)}</ul>
    </section>
  );
}
