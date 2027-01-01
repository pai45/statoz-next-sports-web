"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

import { friendFace, friendLevel, friendXp, Figure, toneOf } from "@/features/duels/components/parts";
import { quizShort } from "@/features/duels/play";
import { pastDuels, tallyWith, useDuelRecord, type PastDuel } from "@/features/duels/store";
import { dayKeyFor, parseDayKey, todayKey } from "@/features/games/daily/day";
import { quizTitle } from "@/features/games/hub/rows";
import { usePicks } from "@/features/picks/state/picks-store";
import { usePredictions } from "@/features/predictions/state/prediction-store";
import { Pull } from "@/features/profile/components/pull";
import { rivalDossier } from "@/features/profile/data/rival-dossier";
import { predictionCounts } from "@/features/profile/history/record";
import { usePlayerStanding } from "@/features/profile/state/player-standing";
import { bestStreak, useStreakSnapshot } from "@/features/streaks";
import { matchById, quizForMatch } from "@/mocks/matches";
import { Face, Head, Key, Page, Quiet, Title } from "@/shared/ui";

import { removeFriend } from "../state/friends-store";
import s from "./friends.module.css";

const shownDuels = 10;

/** One friend: the two of you, who has won more, and how you compare. */
export function FriendPage({ name, onDuel }: { name: string; onDuel: () => void }) {
  const router = useRouter();
  const you = usePlayerStanding(), them = rivalDossier({ name, xp: friendXp(name) });
  const { accuracy } = predictionCounts(usePredictions().predictions), { positions } = usePicks(), streak = bestStreak(useStreakSnapshot(), "overall");
  const past = pastDuels(useDuelRecord()).filter(({ friend }) => friend === name).reverse(), { won, lost } = tallyWith(past, name);
  const [asking, setAsking] = useState(false);

  return (
    <Page>
      <div className={s.meet}>
        <Head title={name} back="/friends" backLabel="Back to your friends" />
        <div className={s.versus}>
          <span><Face src={you.avatarSrc} size={128} you level={you.level} /><b>You</b></span>
          <strong><Figure a={won} b={lost} size={28} /><small>duels</small></strong>
          <span><Face src={friendFace(name)} size={128} level={friendLevel(name)} /><b>{name}</b></span>
        </div>
      </div>
      <div className={s.wideKey}><Key onPress={onDuel}>Duel {name}</Key></div>
      <dl className={s.compare}>
        <Pull label="XP" mine={you.totalXp} theirs={them.totalXp} />
        <Pull label="Answers right" mine={accuracy} theirs={them.predictionAccuracy} unit="%" />
        <Pull label="Picks won" mine={positions.filter(({ status }) => status === "won").length} theirs={them.picksWon} />
        <Pull label="Best streak" mine={streak} theirs={them.bestStreak} />
      </dl>
      {past.length ? (
        <section>
          <Title>Last duels</Title>
          <ul className={s.past}>{past.slice(0, shownDuels).map((duel) => <Past key={duel.id} duel={duel} />)}</ul>
        </section>
      ) : null}
      <div className={s.leave}>
        {asking ? <><b>Remove {name}?</b><span data-tone="miss"><Quiet onPress={() => { removeFriend(name); router.replace("/friends"); }}>Remove</Quiet></span><Quiet onPress={() => setAsking(false)}>Keep</Quiet></>
          : <Quiet onPress={() => setAsking(true)}>Remove friend</Quiet>}
      </div>
    </Page>
  );
}

const date = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short" });
function dayName(at: number): string {
  const key = dayKeyFor(new Date(at)), yesterday = parseDayKey(todayKey())!;
  yesterday.setDate(yesterday.getDate() - 1);
  return key === todayKey() ? "Today" : key === dayKeyFor(yesterday) ? "Yesterday" : date.format(at);
}

function nameOf({ on }: PastDuel): string {
  if (!on) return "Five Questions";
  if (on.kind === "daily") return quizTitle(on.game);
  if (on.kind === "fantasy") return "Fantasy";
  const match = matchById(on.matchId), quiz = match && quizForMatch(match, on.quizId);
  return quiz ? quizShort(quiz) : "Match";
}

const Past = ({ duel }: { duel: PastDuel }) => (
  <li>
    <span><b data-tone={toneOf(duel.result)}>{duel.result === "won" ? "Won" : duel.result === "lost" ? "Lost" : "Draw"}</b><small>{nameOf(duel)}</small></span>
    <Figure a={duel.mine} b={duel.theirs} size={20} lost={duel.result === "won" ? "b" : duel.result === "lost" ? "a" : undefined} />
    <small>{dayName(duel.at)}</small>
  </li>
);
