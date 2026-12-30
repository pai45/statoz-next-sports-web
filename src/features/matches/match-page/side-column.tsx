"use client";

import Link from "next/link";
import type { ReactNode } from "react";

import type { MatchDetailScoreboard, SportMatch } from "@/domain/matches";
import { avatarOptionById } from "@/mocks/onboarding";

import { TeamBadge } from "../components/team-badge";
import { threadFor, useMatchCircle } from "../state/match-circle-store";
import { ordinal } from "./labels";
import { Ball, FormRow, Section } from "./parts";
import s from "./match-page.module.css";

/** Where a side stands: the feed's own figure, or its row in the table. */
function standing({ stats, table }: MatchDetailScoreboard, team: SportMatch["home"], side: "home" | "away"): string | undefined {
  const row = table?.groups.flatMap((group) => group.rows).find((entry) => entry.teamId === team.id);
  return stats.find((stat) => stat.label === "LEAGUE POSITION" || stat.label === "TABLE POSITION")?.[side] ?? (row && ordinal(row.position));
}

/** A side's last five, oldest first. Football's preview has them in one line: "TOT WLWWD // ARS WDDDD". */
function lastFive({ form, intel }: MatchDetailScoreboard, team: SportMatch["home"], side: "home" | "away") {
  if (form) return [...form[side]].reverse().map((game) => ({ result: game.result as string, about: `${game.opponentName} ${game.score}` }));
  const line = intel.facts.find((entry) => entry.label.startsWith("FORM"))?.value ?? "";
  const results = line.split("//").map((part) => part.trim().split(" ")).find(([name]) => name === team.shortName)?.[1];
  return results ? [...results].map((result) => ({ result })) : undefined;
}

/** Before the start: where each side stands and its last five. Only a real preview knows; a demo fixture waits for the start. */
export function ComeIn({ match, scoreboard }: { match: SportMatch; scoreboard: MatchDetailScoreboard }) {
  const sides = (["home", "away"] as const).map((side) => ({ side, team: match[side], place: standing(scoreboard, match[side], side), games: lastFive(scoreboard, match[side], side) }));
  if (!scoreboard.preview || !sides.every(({ place }) => place)) return <Waiting>{match.sport === "football" ? <><Ball />Live from kick-off</> : "Live from the start"}</Waiting>;
  return (
    <Section title={sides.some(({ games }) => games) ? "Form" : "In the table"} wide>
      <div className={s.come} data-bare={sides.some(({ games }) => games) ? undefined : true}>
        {sides.map(({ side, team, place, games }) => (
          <div key={side} data-side={side}>
            <strong>{place}</strong>
            {games ? <FormRow team={team} games={games} order={match.sport === "football" ? "" : ", latest on the right"} /> : <TeamBadge team={team} size={44} />}
          </div>
        ))}
      </div>
    </Section>
  );
}

/** Nothing to show yet, said once in the middle. */
export const Waiting = ({ children }: { children: ReactNode }) => <p className={s.waiting}>{children}</p>;

/** The way into the talk: who is there, not what they said. */
export function Circle({ match }: { match: SportMatch }) {
  const thread = threadFor(useMatchCircle(), match);
  const authors = [...new Map(thread.posts.filter((post) => !post.isDeleted).map((post) => [post.author.displayName, post.author])).values()].slice(0, 4);
  return (
    <Link className={s.circle} href={`/matches/${match.id}/circle`}>
      <span className={s.faces} aria-hidden="true">
        {/* eslint-disable-next-line @next/next/no-img-element -- static avatars. */}
        {authors.map((author) => <img key={author.displayName} src={avatarOptionById(author.avatarId).src} alt="" width={34} height={34} />)}
      </span>
      <strong>Match Circle</strong>
    </Link>
  );
}
