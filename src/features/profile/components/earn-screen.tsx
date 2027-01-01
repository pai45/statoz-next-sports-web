"use client";

import Link from "next/link";

import { Glyph, GroupsIcon, PaidIcon } from "@statoz/design-system/web";
import { fantasyEntryFee, fantasyPrizes } from "@/domain/fantasy/rules";
import { inviteCoins, useInvites } from "@/features/friends/state/referral-store";
import { questionsPerSet, starCoinRewards } from "@/features/games/quiz/constants";
import { TeamBadge } from "@/features/matches/components/team-badge";
import { StreakIcon } from "@/features/shell/components/nav-icons";
import { rewardStops } from "@/features/streaks/road";
import { currentStreak, useStreakSnapshot } from "@/features/streaks/state/streak-store";
import { gameRegistry, quizPathsGameFor } from "@/mocks/games";
import { matchById } from "@/mocks/matches";
import { coinBundles } from "@/mocks/shop";
import { Row, Title } from "@/shared/ui";
import { publicAsset } from "@/shared/config";
import { formatInt } from "@/shared/utils";

import { levelRewards } from "../data/levels";
import { matchName } from "../history/record";
import { usePlayerProgress } from "../state/player-progress";
import { useIsHydrated, useProfileIdentity } from "../state/profile-identity";
import { Coins, Ghost, Tile } from "./parts";
import { ProfileInnerPage } from "./profile-page";
import { LevelHex } from "./stage";
import s from "./wallet.module.css";

/** Every way there is to more coins, what each of them pays, and the packs of the Shop. */
export function EarnScreen({ fantasy }: { /** The next match with a fantasy contest. */ fantasy?: string }) {
  const ready = useIsHydrated();
  return (
    <ProfileInnerPage title="Get coins" back="/profile/wallet" backLabel="Back to your wallet">
      {ready ? <Ways fantasy={fantasy} /> : <div className={s.waiting} aria-busy="true"><Ghost height={62} /><Ghost height={62} /><Ghost height={62} /></div>}
      <section>
        <Title>In the Shop</Title>
        <ul className={s.packs}>
          {coinBundles.slice(0, 3).map((pack) => (
            // eslint-disable-next-line @next/next/no-img-element -- already at the size it is shown
            <li key={pack.id}><Link href="/shop?tab=coins"><img src={publicAsset(`/assets/profile/coins/${pack.id}.webp`)} alt="" width="84" height="76" /><b>{formatInt(pack.coins)}</b><span>₹{formatInt(pack.inr)}</span></Link></li>
          ))}
        </ul>
      </section>
    </ProfileInnerPage>
  );
}

const pays = (coins: number) => <Coins>{formatInt(coins)}</Coins>;

function Ways({ fantasy }: { fantasy?: string }) {
  const match = fantasy ? matchById(fantasy) : undefined, snapshot = useStreakSnapshot(), streak = currentStreak(snapshot, "overall"), { level, band } = usePlayerProgress(), { levelsTaken, primarySport } = useProfileIdentity(), arena = quizPathsGameFor(primarySport), { joined } = useInvites();
  // The next stop on the way that pays coins, or one that waits to be taken.
  const stop = rewardStops(snapshot, streak).find(({ milestone, state }) => milestone.reward.kind === "coins" && state !== "claimed"), reward = stop?.milestone.reward;
  const step = levelRewards.find((one) => one.kind === "coins" && !levelsTaken.includes(one.level)), left = stop ? stop.milestone.days - streak : 0;
  return (
    <ul className={s.ways}>
      <Row mark={<Tile><PaidIcon size={22} /></Tile>} title="Make a pick" note="The less likely it is, the more it pays" href="/picks" />
      {stop && reward?.kind === "coins" ? <Row gold={stop.state === "ready"} mark={<span className={s.flame}><StreakIcon /></span>} title={`${stop.milestone.days} days in a row`} note={stop.state === "ready" ? "Yours to take" : left === 1 ? "1 more day" : `${left} more days`} end={pays(reward.coins)} href="/streaks" /> : null}
      {match ? <Row mark={<><TeamBadge team={match.home} size={32} /><TeamBadge team={match.away} size={32} /></>} title="Fantasy team" note={`${matchName(match)}, ${fantasyEntryFee} to enter`} end={pays(fantasyPrizes[0])} href={`/matches/${match.id}/fantasy`} /> : null}
      {arena ? <Row mark={<Tile><Glyph name="emoji_events" size={22} /></Tile>} title={`All ${questionsPerSet} right in Knowledge Arena`} note="Once for every set" end={pays(starCoinRewards.reduce((sum, coins) => sum + coins))} href={gameRegistry[arena].href} /> : null}
      {step?.kind === "coins" ? <Row gold={level >= step.level} mark={<LevelHex level={step.level} size={32} />} title={`Level ${step.level}`} note={level >= step.level ? "Yours to take" : step.level === level + 1 ? `${formatInt(band.toNextLevel)} XP to go` : `${step.level - level} levels to go`} end={pays(step.coins)} href="/profile/xp" /> : null}
      {joined ? null : <Row mark={<Tile><GroupsIcon size={22} /></Tile>} title="Bring a friend" note="When they join" end={pays(inviteCoins)} href="/friends" />}
    </ul>
  );
}
