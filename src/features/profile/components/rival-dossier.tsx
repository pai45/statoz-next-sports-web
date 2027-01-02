"use client";

import { useEffect, useState } from "react";

import { accentVar, CheckIcon, FlameIcon, PlusIcon, TimerIcon } from "@statoz/design-system/web";
import { useRequireAuth } from "@/features/auth";
import { askFriend, cancelRequest, friendshipWith, removeFriend, useFriends, type Friendship } from "@/features/friends/state/friends-store";
import { useQuizHistory } from "@/features/games/history/use-quiz-history";
import { css, Section } from "@/features/matches/match-page/parts";
import match from "@/features/matches/match-page/match-page.module.css";
import { usePicks } from "@/features/picks/state/picks-store";
import { usePredictions } from "@/features/predictions/state/prediction-store";
import { Bust, Hall, Spotlight } from "@/features/shop/components/spotlight";
import { bannerById } from "@/features/shop/lib/banners";
import { bestStreak, useStreakSnapshot } from "@/features/streaks/state/streak-store";
import { rivalLook, rivalSeedByName } from "@/mocks/leaderboard";
import { avatarForName } from "@/mocks/onboarding";
import { shopFrames } from "@/mocks/shop";
import { shopTeams } from "@/mocks/shop/teams";
import { Face, Key, Modal } from "@/shared/ui";
import { formatInt } from "@/shared/utils";

import { finest, medalStandings, metalName, type MedalCounts } from "../data/medals";
import { rivalDossier } from "../data/rival-dossier";
import { pickCounts, predictionCounts } from "../history/record";
import { usePlayerStanding } from "../state/player-standing";

import { Dial, Dials } from "./dials";
import { MedalArt } from "./medal-art";
import { Pull } from "./pull";
import s from "./rival-dossier.module.css";

/**
 * Another player's profile, the whole screen: they stand in the Shop's light in
 * what they wear, as you do on your own. Under them their place, their level,
 * their best medals, how often they are right, and the two of you side by side.
 *
 * Nothing in it is stored. The face and the look come from the name, the career
 * from `rivalDossier`, so a player is the same on every board that lists them.
 */
export function RivalDossierOverlay({ name, rank, board, score, userRank, onClose }: {
  name: string;
  /** Their place on the board that opened this, and what it is called. */
  rank: number;
  board: string;
  /** What they have on it, in wins or points. A board's own XP is left out: the total under it is the one that counts. */
  score?: string;
  /** Your own place there, if you have one. */
  userRank?: number;
  onClose: () => void;
}) {
  const them = rivalDossier({ name, xp: rivalSeedByName(name)?.base ?? 2500 }), { band } = them;
  const { frameId, bannerId } = rivalLook(name), banner = bannerById(bannerId), face = avatarForName(name).src;
  // Frame and banner of one team give its light, as in the Shop.
  const glow = shopTeams.find((team) => team.frameId === frameId && team.bannerId === bannerId)?.glow;
  const colour = glow ?? shopFrames.find(({ id }) => id === frameId)?.color ?? banner.accent;

  return (
    <Modal title={`${name}’s profile`} size="screen" onClose={onClose}>
      <div className={`${match.page} ${s.page}`} data-rival={name} style={css({ "--home": colour, "--home-kit": colour, "--away": accentVar("violet"), "--away-kit": accentVar("violet"), "--tone": glow ?? banner.accent })}>
        <header className={s.hero}>
          <Hall />
          <Spotlight look={{ avatarId: null, frameId, banner }} glow={glow}>
            <Bust src={face} frameId={frameId} />
            <span className={s.level}><span className="sr-only">Level </span>{them.level}</span>
          </Spotlight>
          <h2>{name}</h2>
          <p className={s.place} data-place={rank}><span className="sr-only">Number </span><b>{rank}</b><span>{board}</span>{score ? <em>{score}</em> : null}</p>
          <Actions name={name} />
          <div className={s.xp}>
            <strong>Level <b>{band.level}</b></strong>
            <em>{formatInt(them.totalXp)} XP</em>
            <span>
              <small>{formatInt(band.intoLevel)} / {formatInt(band.levelSpan)}</small>
              <small>{formatInt(band.toNextLevel)} XP to level {band.level + 1}</small>
              <i><u style={{ width: `${band.fraction * 100}%` }} /></i>
            </span>
          </div>
        </header>

        <div className={`${match.body} ${s.body}`}>
          <TheirMedals counts={them.medals} />
          <Section title="Career" end={<span className={s.streak}><FlameIcon size={20} aria-hidden />Best streak <b>{them.bestStreak}</b></span>}>
            <Dials className={s.dials}>
              <Dial label="Predictions" tone={accentVar("cyan")} percent={them.predictionAccuracy} good={them.correctPredictions} of={them.predictionsMade} />
              <Dial label="Picks" tone={accentVar("lime")} percent={them.pickWinRate} good={them.picksWon} of={them.picksPlaced} />
              <Dial label="Quizzes" tone={accentVar("orange")} percent={them.winRate} good={them.matchWins} of={them.matchesPlayed} />
            </Dials>
          </Section>
          <HeadToHead name={name} face={face} them={them} rank={rank} userRank={userRank} />
        </div>
      </div>
    </Modal>
  );
}

/** A duel is the main thing to do here. Its link takes the place of this screen in the history, so Back returns to the board. */
function Actions({ name }: { name: string }) {
  return (
    <div className={s.actions}>
      <Key href={`/challenge?friend=${encodeURIComponent(name)}`} replace>Challenge</Key>
      <FriendButton name={name} />
    </div>
  );
}

/** What the button says, and for the two that can be undone, what it says before it does. */
const friendWords: Record<Friendship, { says: string; Icon: typeof PlusIcon; undo?: string }> = {
  none: { says: "Add friend", Icon: PlusIcon },
  sent: { says: "Requested", Icon: TimerIcon, undo: "Cancel request?" },
  asked: { says: "Accept request", Icon: CheckIcon },
  friends: { says: "Friends", Icon: CheckIcon, undo: "Remove friend?" },
};

/** You ask and they answer, or they have asked and this is your yes. Undoing either takes a second press. */
function FriendButton({ name }: { name: string }) {
  const requireAuth = useRequireAuth(), stands = friendshipWith(useFriends(), name), { says, Icon, undo } = friendWords[stands];
  /** What is about to be undone. Their answer can come in between, and then it is not this any more. */
  const [undoing, setUndoing] = useState<Friendship | null>(null), sure = undoing === stands;
  useEffect(() => {
    if (!undoing) return;
    const timer = window.setTimeout(() => setUndoing(null), 4000);
    return () => window.clearTimeout(timer);
  }, [undoing]);

  function press() {
    if (!requireAuth({ intent: "add friends" })) return;
    if (!undo) askFriend(name);
    else if (!sure) return setUndoing(stands);
    else if (stands === "sent") cancelRequest(name);
    else removeFriend(name);
    setUndoing(null);
  }
  return <button type="button" className={s.add} data-stands={stands} onClick={press}>{sure ? null : <Icon size={18} aria-hidden />}<span aria-live="polite">{sure ? undo : says}</span></button>;
}

/** What they have won, the finest first. */
function TheirMedals({ counts }: { counts: MedalCounts }) {
  const won = finest(medalStandings(counts));
  return won.length ? (
    <Section title="Medals" end={<span className={s.streak}><b>{won.length}</b> of 12</span>}>
      <ul className={s.medals}>{won.slice(0, 8).map((medal) => <li key={medal.id}><MedalArt medal={medal} share={0} size={58} /><b>{medal.name}</b><small>{metalName(medal.tier)}</small></li>)}</ul>
    </Section>
  ) : null;
}

function HeadToHead({ name, face, them, rank, userRank }: { name: string; face: string; them: ReturnType<typeof rivalDossier>; rank: number; userRank?: number }) {
  const you = usePlayerStanding(), quizzes = useQuizHistory(), streak = bestStreak(useStreakSnapshot(), "overall");
  const { accuracy } = predictionCounts(usePredictions().predictions), { winRate } = pickCounts(usePicks().positions);
  const solved = quizzes.filter(({ game, tone }) => game !== "duel" && tone === "hit").length;
  return (
    <Section title="Head to head" wide>
      <div className={s.versus}>
        <span><Face src={you.avatarSrc} size={88} you level={you.level} /><b>You</b></span>
        <span><Face src={face} size={88} level={them.level} /><b>{name}</b></span>
        <dl>
          {userRank ? <Pull label="Place" mine={userRank} theirs={rank} lower /> : null}
          <Pull label="XP" mine={you.totalXp} theirs={them.totalXp} />
          <Pull label="Predictions right" mine={accuracy} theirs={them.predictionAccuracy} unit="%" />
          <Pull label="Picks won" mine={winRate} theirs={them.pickWinRate} unit="%" />
          <Pull label="Quizzes solved" mine={solved} theirs={them.matchWins} />
          <Pull label="Best streak" mine={streak} theirs={them.bestStreak} />
        </dl>
      </div>
    </Section>
  );
}
