import type { CSSProperties } from "react";

import { crestForSport } from "@/domain/matches";
import type { Sport } from "@/domain/sports";
import { TeamBadge } from "@/features/matches/components/team-badge";
import { avatarForName } from "@/features/onboarding";
import { publicAsset } from "@/shared/config";

import type { LeaderboardEntry } from "../types";
import styles from "./board.module.css";

/** How the board dresses who is on it: the face and frame the player wears now, and the sport whose crest a side gets. */
export type OwnLook = { avatarSrc?: string; frameColor?: string; sport: Sport };

/** Who an entry is: a face in its metal, or a side's crest. `size` is the crest's; a face fills its place. */
export function EntryFace({ entry, own, size }: { entry: LeaderboardEntry; own: OwnLook; size: number }) {
  if (entry.team) return <span className={styles.crest}><TeamBadge team={{ ...entry.team, crest: crestForSport(own.sport) }} size={size} /></span>;
  const src = (entry.isUser && own.avatarSrc) || avatarForName(entry.name).src;
  return (
    <span className={styles.face} style={entry.isUser && own.frameColor ? ({ "--rim": own.frameColor } as CSSProperties) : undefined}>
      {/* eslint-disable-next-line @next/next/no-img-element -- already at the size it is shown */}
      <img src={publicAsset(src)} alt="" decoding="async" />
    </span>
  );
}

/** "You" for the player. A side keeps its name, also the one they back. */
export const entryName = (entry: LeaderboardEntry) => (entry.isUser && !entry.team ? "You" : entry.name);
