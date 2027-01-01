"use client";

import { memo } from "react";

import { Podium } from "@/shared/ui";
import { formatInt } from "@/shared/utils";

import type { LeaderboardEntry, ScoreMeta } from "../types";
import { EntryFace, entryName, type OwnLook } from "./entry-face";

const units: Record<string, string> = { W: "wins", PTS: "pts" };

/** The board's first three on the podium. */
export const PodiumStage = memo(function PodiumStage({ entries, meta, own, onOpen }: {
  entries: readonly LeaderboardEntry[];
  meta: ScoreMeta;
  own: OwnLook;
  /** Omitted on a team board, whose sides open nothing. */
  onOpen?: (entry: LeaderboardEntry) => void;
}) {
  return (
    <Podium people={entries.slice(0, 3).map((entry) => ({
      key: entry.name, name: entryName(entry), value: formatInt(entry.score), unit: units[meta.unit] ?? meta.unit, self: entry.isUser,
      face: (size: number) => <EntryFace entry={entry} own={own} size={size} />,
      ...(onOpen ? { action: "Open profile", onOpen: () => onOpen(entry) } : {}),
    }))} />
  );
});
