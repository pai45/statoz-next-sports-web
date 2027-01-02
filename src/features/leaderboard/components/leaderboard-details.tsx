"use client";

import type { RefObject } from "react";

import { exactScorePoints, scorelineContestPrizes } from "@/domain/predictions";
import { formatInt } from "@/shared/utils/format";

import { windowRange, type LeaderboardWindow } from "../periods";
import type { LeaderboardSelection } from "../selection";
import { closeSheet, Sheet } from "./sheet";
import styles from "./sheet.module.css";

/** How the open board ranks, in a few lines. */
export function LeaderboardDetails({ selection, name, period, comparison, anchor, onClose }: {
  selection: LeaderboardSelection;
  name: string;
  period: LeaderboardWindow | null;
  comparison: string;
  anchor: RefObject<HTMLElement | null>;
  onClose: () => void;
}) {
  const { type, board } = selection;
  const counts = type === "scoreline" ? `${exactScorePoints} points for the exact score and ${exactScorePoints - 1} for the right result, added up over every match.`
    : type === "fantasy" ? "Your team's points from every match played in this time."
    : type === "games" ? `Your wins in ${name}.`
    : board === "teams" ? "The points of each national side."
    : `The XP you earn by predicting ${name} matches.`;
  const range = period ? windowRange(period) : null;
  const ends = period?.end ? new Date(period.end).toLocaleString(undefined, { weekday: "long", day: "numeric", month: "long", hour: "numeric", minute: "2-digit" }) : null;
  return (
    <Sheet label="How ranking works" anchor={anchor} onClose={onClose}>
      <h2>How ranking works</h2>
      <dl className={styles.rules}>
        <div><dt>What counts</dt><dd>{counts}</dd></div>
        {type === "scoreline" ? <div><dt>Prizes</dt><dd>{scorelineContestPrizes.map(formatInt).join(", ").replace(/, (?=[^ ]+$)/, " and ")} Oz for the first three of each week.</dd></div> : null}
        <div><dt>{range ?? "All time"}</dt><dd>{ends ? `A new board starts on ${ends}, your time.` : "This board never starts again."}</dd></div>
        <div><dt>Arrows</dt><dd>Places won or lost since {comparison}. Level scores go by name, A to Z.</dd></div>
        <div><dt>Who you play against</dt><dd>The others are sample players. Your place comes from what you have earned on this device.</dd></div>
      </dl>
      <button type="button" className={styles.done} onClick={closeSheet}>Got it</button>
    </Sheet>
  );
}
