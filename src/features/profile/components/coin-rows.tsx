"use client";

import type { ReactNode } from "react";

import { AutoAwesomeIcon, GroupsIcon, MenuBookIcon, PaidIcon, QuizIcon, ShopIcon, StyleIcon, TrophyIcon } from "@statoz/design-system/web";
import { outcomeFor } from "@/domain/predictions";
import type { EconomyTransaction } from "@/features/economy";
import { TeamBadge } from "@/features/matches/components/team-badge";
import { Mark } from "@/features/matches/match-page/picks";
import { StreakIcon } from "@/features/shell/components/nav-icons";
import { avatarFace, bannerArt, frameArt } from "@/features/shop/lib/shop-art";
import { bannerById } from "@/features/shop/lib/banners";
import { matchById } from "@/mocks/matches";
import { Key, Modal, Row } from "@/shared/ui";
import { publicAsset } from "@/shared/config";
import { formatInt } from "@/shared/utils";

import { coinWords, type CoinKind, type CoinWords } from "../data/coin-words";
import { matchName, type PlacedPick } from "../history/record";
import { Coins, signedCoins, Tile } from "./parts";
import s from "./wallet.module.css";

/** One entry of the purse, with the pick or the match it came from. */
export type CoinEntry = Omit<EconomyTransaction, "kind" | "title"> & CoinWords & { mark: ReactNode };

const icons: Record<CoinKind, ReactNode> = {
  pick: <PaidIcon size={22} />, contest: <TrophyIcon size={22} />, fantasy: <TrophyIcon size={22} />, shop: <ShopIcon size={22} />, pack: <PaidIcon size={22} />,
  streak: <span className={s.flame}><StreakIcon /></span>, friend: <GroupsIcon size={22} />, level: <StyleIcon size={22} />, gift: <AutoAwesomeIcon size={22} />, quiz: <QuizIcon size={22} />, other: <MenuBookIcon size={22} />,
};

/** A player in our octagon, a frame or a banner, small. */
export function ItemMark({ kind, id, size = 44 }: { kind: "avatar" | "frame" | "banner"; id: string; size?: number }) {
  const src = kind === "avatar" ? avatarFace(id) : kind === "frame" ? frameArt(id) : bannerArt(bannerById(id), "card");
  // eslint-disable-next-line @next/next/no-img-element -- already at the size it is shown
  return <span className={s.item} data-kind={kind} style={{ width: size, height: size }}><img src={publicAsset(src)} alt="" loading="lazy" /></span>;
}

const ofMatch = /^(?:reward-)?(?:fantasy|quiz)-(?:entry|prize)-(.+?)$/;

/** The purse's entries in words, the latest first. What cost nothing is not one of them. */
export function coinEntries(transactions: readonly EconomyTransaction[], placed: readonly PlacedPick[]): CoinEntry[] {
  return transactions.filter(({ delta }) => delta !== 0).map((entry) => {
    const words = coinWords(entry);
    if (words.kind === "pick") {
      const pick = placed.find(({ position }) => entry.id.includes(position.id)), outcome = pick && outcomeFor(pick.market, pick.position.outcomeId);
      if (pick) return { ...entry, ...words, title: pick.name, href: `/picks/${pick.market.id}`, go: "See the pick", mark: outcome ? <Mark market={pick.market} outcome={outcome} /> : <Tile>{icons.pick}</Tile> };
    }
    const match = words.kind === "fantasy" || words.kind === "contest" ? matchIn(entry.id) : undefined;
    if (match) return { ...entry, ...words, title: matchName(match), note: entry.delta > 0 ? `${words.title}${words.note ? `, ${words.note.toLowerCase()}` : ""}` : words.note, href: `/matches/${match.id}`, go: "See the match", mark: <><TeamBadge team={match.home} size={32} />{match.sport === "motorsport" ? null : <TeamBadge team={match.away} size={32} />}</> };
    return { ...entry, ...words, mark: words.item ? <ItemMark {...words.item} /> : <Tile>{icons[words.kind]}</Tile> };
  });
}

/** An id ends in its time and its quiz, so the match is the longest start of it that is one. */
function matchIn(id: string) {
  const parts = (ofMatch.exec(id)?.[1] ?? "").split("-");
  for (let n = parts.length; n; n--) { const match = matchById(parts.slice(0, n).join("-")); if (match) return match; }
}

const clock = new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit" });
export const CoinRow = ({ entry, when, onPress }: { entry: CoinEntry; /** Its time, where the day is said above it. */ when?: string; onPress: () => void }) => (
  <Row mark={entry.mark} title={entry.title} note={[entry.note, when].filter(Boolean).join(" · ") || undefined} value={signedCoins(entry.delta)} tone={entry.delta > 0 ? "gold" : undefined} onPress={onPress} />
);
export const timeOf = (iso: string) => (Date.parse(iso) ? clock.format(new Date(iso)) : undefined);

const longDay = new Intl.DateTimeFormat("en-GB", { weekday: "long", day: "numeric", month: "long" });

/** What it was, when, and what it left in the purse. */
export function Receipt({ entry, onClose }: { entry: CoinEntry; onClose: () => void }) {
  return (
    <Modal title={entry.title} size="dialog" onClose={onClose} footer={<Key href={entry.href}>{entry.go}</Key>}>
      <div className={s.receipt}>
        <p className={s.big}><Coins plain={entry.delta < 0}>{signedCoins(entry.delta)}</Coins></p>
        <dl>
          {entry.note ? <div><dt>What</dt><dd>{entry.note}</dd></div> : null}
          {Date.parse(entry.at) ? <div><dt>When</dt><dd>{longDay.format(new Date(entry.at))}, {timeOf(entry.at)}</dd></div> : null}
          <div><dt>Before</dt><dd><Coins plain>{formatInt(entry.balanceAfter - entry.delta)}</Coins></dd></div>
          <div><dt>After</dt><dd><Coins plain>{formatInt(entry.balanceAfter)}</Coins></dd></div>
        </dl>
      </div>
    </Modal>
  );
}
