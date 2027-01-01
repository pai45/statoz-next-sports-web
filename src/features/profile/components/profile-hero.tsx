"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

import { ChevronRightIcon, CopyIcon, EditIcon, GroupsIcon } from "@statoz/design-system/web";
import { useRouter } from "next/navigation";
import { Back } from "@/features/matches/match-page/parts";
import match from "@/features/matches/match-page/match-page.module.css";
import { useFriendCounts } from "@/features/friends";
import { Bust, Hall, Spotlight } from "@/features/shop/components/spotlight";
import { useWorn } from "@/features/shop/hooks/use-worn";
import { bannerById } from "@/features/shop/lib/banners";
import { teamWorn } from "@/features/shop/lib/looks";
import { formatInt } from "@/shared/utils";

import type { PlayerProgress } from "../state/player-progress";
import styles from "./clubhouse.module.css";

export type ProfileHeroProps = {
  progress: PlayerProgress;
  displayName: string;
  playerTag: string | null;
  onEditAvatar: () => void;
  onEditBanner: () => void;
};

export function ProfileHero({
  progress, displayName, playerTag, onEditAvatar, onEditBanner,
}: ProfileHeroProps) {
  const worn = useWorn();
  const friends = useFriendCounts();
  const router = useRouter();
  const { band } = progress;

  return (
    <header className={styles.hero}>
      <Hall />
      <div className={styles.tools}>
        <button className={match.back} type="button" aria-label="Go back"
          onClick={() => window.history.length > 1 ? router.back() : router.push("/")}><Back /></button>
        <button type="button" onClick={onEditBanner} aria-label="Edit banner"><EditIcon size={16} /> Banner</button>
      </div>
      <Spotlight look={{ avatarId: worn.avatar, frameId: worn.frame, banner: bannerById(worn.banner) }} glow={teamWorn(worn)?.glow}>
        <button type="button" className={styles.avatar} aria-label="Edit avatar" title="Edit avatar" onClick={onEditAvatar}>
          <Bust avatarId={worn.avatar} frameId={worn.frame} />
          <span className={styles.pencil}><EditIcon size={16} /></span>
        </button>
      </Spotlight>
      <h1>{displayName}</h1>
      <div className={styles.social}>
        <PlayerTag tag={playerTag} />
        <Link href="/friends" aria-label={`Open friends, ${friends.total} friends, ${friends.online} online`}>
          <GroupsIcon size={18} /> Friends · {friends.total}
          {friends.online > 0 && <span className={styles.online}>{friends.online} online</span>}
        </Link>
      </div>
      <Link href="/profile/xp" className={`${match.yoursInner} ${styles.xp}`}
        aria-label={`View XP progress, level ${band.level}. ${band.intoLevel} of ${band.levelSpan} XP, ${band.toNextLevel} XP to next level`}>
        <strong>Level <b>{band.level}</b></strong>
        <span className={styles.gauge}>
          <span>{formatInt(band.intoLevel)} / {formatInt(band.levelSpan)} XP</span>
          <span>{formatInt(band.toNextLevel)} XP to level {band.level + 1}</span>
          <span className={styles.track}><i style={{ width: `${band.fraction * 100}%` }} /></span>
        </span>
        <span className={styles.xpLink}>{formatInt(progress.totalXp)} XP <ChevronRightIcon size={20} /></span>
      </Link>
    </header>
  );
}

function PlayerTag({ tag }: { tag: string | null }) {
  const [notice, setNotice] = useState("");

  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(""), 1800);
    return () => window.clearTimeout(timer);
  }, [notice]);

  async function copy() {
    if (!tag) return;
    try {
      await navigator.clipboard.writeText(tag);
      setNotice("Copied");
    } catch {
      setNotice("Copy unavailable");
    }
  }

  return (
    <button type="button" onClick={copy} disabled={!tag} aria-label={tag ? `Copy player tag ${tag}` : "Player tag loading"}>
      {tag ?? "••••-••••"} <CopyIcon size={15} />
      <span role="status">{notice}</span>
    </button>
  );
}
