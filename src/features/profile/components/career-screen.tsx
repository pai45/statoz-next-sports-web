"use client";

import { useEffect } from "react";

import Link from "next/link";

import { CheckIcon, EditIcon, GroupsIcon, ShareIcon, StyleIcon } from "@statoz/design-system/web";
import { AdSlot } from "@/features/ads";
import { loginHref, useAuthSession } from "@/features/auth";
import { pickMarketById } from "@/mocks/picks";
import { clubByKey } from "@/mocks/onboarding/followable-leagues";
import { sideColors } from "@/features/matches/match-page/colors";
import { useKickoff } from "@/features/matches/match-page/hero";
import { Mark } from "@/features/matches/match-page/picks";
import { css } from "@/features/matches/match-page/parts";
import { TeamBadge } from "@/features/matches/components/team-badge";
import { raceName, shortTeamName } from "@/features/matches/short-names";
import { ClubCrest } from "@/features/onboarding/components/club-crest";
import { isExamplePick } from "@/features/picks/state/picks-store";
import { isExampleCard } from "@/features/predictions/state/prediction-store";
import { StreakIcon } from "@/features/shell/components/nav-icons";
import { useWorn } from "@/features/shop/hooks/use-worn";
import { rewardName, rewardStanding, rewardStops } from "@/features/streaks/road";
import { currentStreak, useStreakSnapshot } from "@/features/streaks/state/streak-store";
import { outcomeFor } from "@/domain/predictions";
import { Empty, Key, Row, SmallKey, Title } from "@/shared/ui";
import { formatInt } from "@/shared/utils";

import { finest, hanging, metalName, nearest, stillToDo, titleOf, type MedalStanding } from "../data/medals";
import { nextReward } from "../data/levels";
import { answersRun, coinsRun, isRevealed, marksOf, matchName, profitOf, type PlacedPick, type PlayedMatch } from "../history/record";
import { Lights } from "../history/ticket";
import { usePlayed, type Played } from "../state/medals";
import { useNextMatch } from "../state/next-up";
import { usePlayerProgress } from "../state/player-progress";
import { loadOrCreatePlayerTag, useIsHydrated, useProfileIdentity } from "../state/profile-identity";
import { playerDisplayName } from "../state/player-standing";
import { MedalArt } from "./medal-art";
import { Acts, Coins, Ghost, Lamps, More, signedCoins, Stub, Xp } from "./parts";
import { ProfileTabPage, Two } from "./profile-page";
import { LevelHex, Nameplate, Plinth, Stage, Thing, You, lampsFor } from "./stage";
import s from "./career.module.css";

/**
 * The first page of yours: you on your stage in what you wear, and beside it
 * what you could win next, your medals, how you do and your best nights. All of
 * it is counted from what you really played.
 */
export function CareerScreen() {
  const ready = useIsHydrated(), { status } = useAuthSession();
  return <ProfileTabPage tab="career">{!ready || status === "hydrating" ? <Waiting /> : <Career guest={status === "guest"} />}</ProfileTabPage>;
}

/** The stage is there at once, so nothing jumps when the rest has been read. */
const Waiting = () => (
  <Two stage={<Stage label="Loading"><Thing><span className={s.nobody} /></Thing><Plinth id="wait" lit={0} /></Stage>}>
    <div className={s.waiting} aria-busy="true"><Ghost height={18} width={140} /><Ghost height={210} /><Ghost height={120} /></div>
  </Two>
);

function Career({ guest }: { guest: boolean }) {
  const identity = useProfileIdentity(), all = usePlayed(), { level, band } = usePlayerProgress();
  // The tag is made on the first visit; your pass and a friend's invite both need it.
  useEffect(() => { if (!guest) loadOrCreatePlayerTag(); }, [guest]);
  // The examples everybody starts with are not their own first steps.
  const started = { club: identity.clubs.length > 0, match: all.played.some(({ match }) => !isExampleCard(match.id)), quiz: all.plays.length > 0, pick: all.placed.some(({ position }) => !isExamplePick(position)) };
  const first = Object.values(started).some((done) => !done) && finest(all.medals).length < 2;

  return (
    <Two stage={<Me guest={guest} medals={all.medals} level={level} share={band.fraction} toGo={band.toNextLevel} />}>
      {first ? <FirstDay started={started} guest={guest} /> : <NextUp all={all} level={level} toGo={band.toNextLevel} share={band.fraction} />}
      <Shelf medals={all.medals} />
      {started.match || started.quiz || started.pick ? <><Record {...all} /><Best {...all} /></> : null}
      <div className={s.ad}><AdSlot placement="profile-dossier" /></div>
    </Two>
  );
}

/* ---- You ---- */

function Me({ guest, medals, level, share, toGo }: { guest: boolean; medals: MedalStanding[]; level: number; share: number; toGo: number }) {
  const { displayName, clubs, title, pins } = useProfileIdentity(), worn = useWorn();
  const club = clubs[0] ? clubByKey(clubs[0]) : undefined, hung = hanging(medals, pins);
  return (
    <Stage label="You" bannerId={worn.banner}>
      {hung.slice(0, 2).map((medal, i) => <Link key={medal.id} href={`/profile/medals/${medal.id}`} className={s.hang} data-right={i === 1 || undefined} aria-label={`${medal.name}, ${metalName(medal.tier)}`}><MedalArt medal={medal} size={58} hang={46} /></Link>)}
      <Thing><You avatarId={worn.avatar} frameId={worn.frame} level={level} /></Thing>
      <Plinth id="me" lit={lampsFor(share)} />
      {guest ? <Nameplate name="Guest" /> : (
        <Nameplate name={displayName || playerDisplayName} under={titleOf(medals, title)?.name} left={club ? <ClubCrest club={club} size={40} /> : null}
          right={<Link href="/profile/look" className={s.pen} aria-label="Change how you look"><EditIcon size={20} /></Link>} />
      )}
      {guest ? (
        <div className={s.login}><Key href={loginHref("/profile")}>Log in</Key><p>Keep your streak, earn coins, win medals</p></div>
      ) : (
        <>
          <Link href="/profile/xp" className={s.xp}>{formatInt(toGo)} XP to level {level + 1}</Link>
          <Acts items={[{ label: "Your look", icon: <StyleIcon size={19} />, href: "/profile/look" }, { label: "Your pass", icon: <ShareIcon size={19} />, href: "/profile/pass" }, { label: "Friends", icon: <GroupsIcon size={19} />, href: "/friends" }]} />
        </>
      )}
    </Stage>
  );
}

/* ---- What to do next ---- */

/** Four lamps to light, and nothing to read. */
function FirstDay({ started, guest }: { started: Record<"club" | "match" | "quiz" | "pick", boolean>; guest: boolean }) {
  const next = useNextMatch(), done = Object.values(started).filter(Boolean).length;
  const match = next ? `/matches/${next.match.id}/predict/${next.quiz.id}` : "/";
  const steps = [
    { done: started.club, title: "Choose your club", note: "It goes on your nameplate", go: "Choose", href: "/profile/clubs" },
    { done: started.match, title: "Predict a match", note: next ? matchName(next.match) : undefined, go: "Predict", href: match },
    { done: started.quiz, title: "Play a quiz", note: "New ones every day", go: "Play", href: "/quiz" },
    { done: started.pick, title: "Make a pick", note: guest ? "1,000 coins are waiting" : "Put your coins on it", go: guest ? "Log in" : "Pick", href: guest ? loginHref("/picks") : "/picks" },
  ];
  return (
    <section>
      <Title end={<span className={s.soft}>{done} of 4</span>}>Your first day</Title>
      <ol className={s.rows}>
        {steps.map((step, i) => <Row key={step.title} mark={<span className={s.lampdot} data-on={step.done || undefined}>{step.done ? <CheckIcon size={20} /> : i + 1}</span>} title={step.title} note={step.done ? undefined : step.note} end={step.done ? <span className="sr-only">Done</span> : <SmallKey href={step.href} label={`${step.go}: ${step.title}`}>{step.go}</SmallKey>} />)}
      </ol>
    </section>
  );
}

function NextUp({ all, level, toGo, share }: { all: Played; level: number; toGo: number; share: number }) {
  const sealed = all.played.filter((one) => one.sealed.length > 0);
  return (
    <section>
      <Title>{nearest(all.medals)[0]?.share >= 0.5 ? "Almost yours" : "Next up"}</Title>
      {sealed.length ? (
        <ul className={s.waits}><Row gold mark={<span className={s.sealed}><TeamBadge team={sealed[0].match.home} size={32} />{sealed[0].match.sport === "motorsport" ? null : <TeamBadge team={sealed[0].match.away} size={32} />}</span>}
          title={sealed.length === 1 ? "1 result to open" : `${sealed.length} results to open`} end={<SmallKey gold href="/profile/history/predict">Open</SmallKey>} /></ul>
      ) : null}
      <NextMatch medals={all.medals} />
      <div className={s.duo}><StreakBox /><LevelBox level={level} toGo={toGo} share={share} /></div>
    </section>
  );
}

/** The next match to predict, and the two medals it could take furthest. */
function NextMatch({ medals }: { medals: MedalStanding[] }) {
  const next = useNextMatch();
  if (!next) return <Empty icon={<CheckIcon size={34} />} action={<Key href="/quiz">Play a quiz</Key>}>You have predicted every match there is</Empty>;
  return <MatchTicket {...next} medals={medals} />;
}

function MatchTicket({ match, quiz, medals }: NonNullable<ReturnType<typeof useNextMatch>> & { medals: MedalStanding[] }) {
  const { time, day } = useKickoff(match), race = match.sport === "motorsport", wash = sideColors({ match });
  const wins = medals.filter(({ group, next }) => group === "Predictions" && next !== null).sort((a, b) => b.share - a.share).slice(0, 2);
  return (
    <div className={s.next} role="group" aria-label={matchName(match)} style={css({ "--a": wash.home, "--b": race ? wash.home : wash.away })}>
      <div className={s.meet}>
        <span><TeamBadge team={match.home} size={52} /><small>{race ? raceName(match.home.name) : shortTeamName(match.sport, match.home)}</small></span>
        <span className={s.when}><time dateTime={match.kickoff}>{time}</time><small>{day}</small></span>
        {race ? null : <span><TeamBadge team={match.away} size={52} /><small>{shortTeamName(match.sport, match.away)}</small></span>}
      </div>
      {wins.length ? <ul>{wins.map((medal) => <li key={medal.id}><MedalArt medal={medal} size={46} /><span><b>{medal.name}</b>{stillToDo(medal)}</span></li>)}</ul> : null}
      <Key href={`/matches/${match.id}/predict/${quiz.id}`}>Predict</Key>
    </div>
  );
}

function StreakBox() {
  const snapshot = useStreakSnapshot(), streak = currentStreak(snapshot, "overall");
  const stops = rewardStops(snapshot, streak), stop = stops.find(({ state }) => state === "ready") ?? stops.find(({ state }) => state === "next");
  const days = stop?.milestone.days ?? 7, lamps = Math.min(days, 10), reward = stop?.milestone.reward;
  return (
    <Link href="/streaks" className={s.box}>
      <span><i className={s.flame}><StreakIcon /></i><b>{streak}</b><small>of {days} days</small></span>
      <Lamps tone="fire" of={lamps} lit={stop?.state === "ready" ? lamps : Math.floor((lamps * streak) / days)} />
      <em>{reward?.kind === "coins" ? <Coins>{formatInt(reward.coins)}</Coins> : stop ? rewardName(stop.milestone) : "Keep it burning"}{stop ? <span>{rewardStanding(stop, streak)}</span> : null}</em>
    </Link>
  );
}

function LevelBox({ level, toGo, share }: { level: number; toGo: number; share: number }) {
  const reward = nextReward(level);
  return (
    <Link href="/profile/xp" className={s.box}>
      <span><LevelHex level={level + 1} size={28} /><b>{formatInt(toGo)}</b><small>XP to go</small></span>
      <Lamps tone="xp" of={10} lit={Math.floor(share * 10)} />
      <em>{reward ? <>{reward.kind === "coins" ? <Coins>{reward.coins}</Coins> : reward.name}<span>at level {reward.level}</span></> : "You have every level’s reward"}</em>
    </Link>
  );
}

/* ---- What you have ---- */

function Shelf({ medals }: { medals: MedalStanding[] }) {
  const won = finest(medals), shown = [...won, ...nearest(medals).filter((one) => !won.includes(one)), ...medals.filter(({ have }) => have === 0)].slice(0, 4);
  return (
    <section>
      <Title end={<More href="/profile/medals" label={`All medals, ${won.length} of ${medals.length} won`}>{won.length} of {medals.length}</More>}>Medals</Title>
      <ul className={s.shelf}>{shown.map((medal) => <li key={medal.id}><Link href={`/profile/medals/${medal.id}`} aria-label={`${medal.name}, ${medal.tier ? metalName(medal.tier) : "not won yet"}`}><MedalArt medal={medal} size={76} /></Link></li>)}</ul>
    </section>
  );
}

/** The last few of something as lights, the latest on the right. */
const lastFew = (marks: readonly ("right" | "wrong")[]) => marks.slice(0, 5).toReversed();

function Record({ played, placed, plays }: Played) {
  const revealed = played.filter(isRevealed), answers = lastFew(revealed.flatMap((one) => marksOf(one).toReversed()).flatMap((mark) => (mark === "right" || mark === "wrong" ? [mark] : [])));
  const over = placed.filter(({ position }) => position.status === "won" || position.status === "lost"), picks = lastFew(over.map(({ position }) => (position.status === "won" ? "right" : "wrong")));
  const profit = coinsRun(placed).steps.at(-1)?.value ?? 0, { right, of } = answersRun(played), quizzes = plays.filter(({ game }) => game !== "duel");
  const lights = (marks: ("right" | "wrong")[], word: string) => (marks.length ? <Lights marks={marks} label={`The last ${marks.length}: ${marks.filter((mark) => mark === "right").length} ${word}`} /> : <small>Not yet</small>);
  return (
    <section>
      <Title>Your record</Title>
      <div className={s.record}>
        <Link href="/profile/history/predict"><span>Predictions</span><b>{of ? `${Math.round((100 * right) / of)}%` : "–"}</b>{lights(answers, "right")}</Link>
        <Link href="/profile/history/pick"><span>Picks</span><b data-gold={profit > 0 || undefined}>{over.length ? signedCoins(profit) : "–"}</b>{lights(picks, "won")}</Link>
        <Link href="/profile/history/quizzes"><span>Quizzes</span><b>{quizzes.length ? quizzes.filter(({ tone }) => tone === "hit").length : "–"}</b><small>{quizzes.length ? `solved of ${quizzes.length}` : "Not yet"}</small></Link>
      </div>
    </section>
  );
}

/** Your best night of each kind, as the stub of its ticket. */
function Best({ played, placed, streak }: Played) {
  const night = bestMatch(played), pick = bestPick(placed);
  if (!night && !pick && streak < 2) return null;
  return (
    <section>
      <Title>Your best</Title>
      <ul className={s.stubs}>
        {night ? <Stub href={`/matches/${night.match.id}`} mark={<span>{[night.match.home, ...(night.match.sport === "motorsport" ? [] : [night.match.away])].map((team, i) => <TeamBadge key={i} team={team} size={34} />)}</span>} value={night.xp ? <Xp>+{night.xp} XP</Xp> : null} title={night.good === night.total ? `All ${night.total} right` : `${night.good} of ${night.total} right`} note={matchName(night.match)} /> : null}
        {pick ? <PickStub {...pick} /> : null}
        {streak > 1 ? <Stub href="/streaks" mark={<span className={s.flame}><StreakIcon /></span>} title={`${streak} days in a row`} note="Your longest streak" /> : null}
      </ul>
    </section>
  );
}

const bestMatch = (played: PlayedMatch[]) => played.filter((one) => isRevealed(one) && one.good > 0).sort((a, b) => b.good / b.total - a.good / a.total || b.total - a.total || b.xp - a.xp)[0];
const bestPick = (placed: PlacedPick[]) => placed.filter(({ position }) => position.status === "won" && profitOf(position) > 0).sort((a, b) => profitOf(b.position) - profitOf(a.position))[0];

function PickStub({ position, name }: PlacedPick) {
  const market = pickMarketById(position.marketId), outcome = market && outcomeFor(market, position.outcomeId);
  return <Stub href={`/picks/${position.marketId}`} mark={<span>{market && outcome ? <Mark market={market} outcome={outcome} /> : null}</span>} value={<Coins>{signedCoins(profitOf(position))}</Coins>} title="Biggest win" note={`${name} at ${Math.round(position.averageProbabilityPercent)}%`} />;
}
