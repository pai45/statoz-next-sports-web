"use client";

import { useSearchParams } from "next/navigation";
import type { CSSProperties, ReactNode } from "react";

import type { LeagueTableRow } from "@/domain/leagues";
import type { SportTeam } from "@/domain/matches";
import type { Sport } from "@/domain/sports";
import { TeamBadge } from "@/features/matches/components/team-badge";
import { useBrowserTimeZone } from "@/features/matches/use-browser-time-zone";
import { useProfileIdentity } from "@/features/profile/state/profile-identity";
import { clubOf } from "@/mocks/onboarding/followable-leagues";
import { publicAsset } from "@/shared/config";
import { BackLink } from "@/shared/ui";

import s from "./leagues.module.css";

/* What the league and team pages share. */

export const css = (vars: Record<string, string | number | undefined>) => vars as CSSProperties;
export const sceneOf = (sport: Sport) => publicAsset(`/assets/backgrounds/hub/${sport}-wide.svg`);
/** 1st, 2nd, 3rd, 11th. */
export const ordinal = (place: number) => `${place}${place % 100 > 10 && place % 100 < 14 ? "th" : (["th", "st", "nd", "rd"][place % 10] ?? "th")}`;

/** The tab is in the address, so a link can open one and the back button leaves the page. */
export function useTab<Id extends string>(tabs: readonly { id: Id }[]): [Id, (id: Id) => void] {
  const asked = useSearchParams().get("tab");
  return [
    tabs.find((tab) => tab.id === asked)?.id ?? tabs[0].id,
    (id) => window.history.replaceState(null, "", id === tabs[0].id ? window.location.pathname : `?tab=${id}`),
  ];
}

/** Whether a side is one you follow. */
export function useYours(sport: Sport): (team?: SportTeam) => boolean {
  const { clubs } = useProfileIdentity();
  return (team) => team !== undefined && clubs.length > 0 && clubs.includes(clubOf(sport, team)?.key ?? "");
}

/** Dates and times where the reader is. */
export function useDates() {
  const timeZone = useBrowserTimeZone();
  const write = (iso: string, options: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat("en-GB", { ...options, timeZone }).format(new Date(iso));
  return {
    day: (iso: string) => write(iso, { weekday: "short", day: "numeric", month: "short" }),
    date: (iso: string) => write(iso, { day: "numeric", month: "short" }),
    time: (iso: string) => write(iso, { hour: "2-digit", minute: "2-digit", hour12: false }),
  };
}

/** The top of the page: the way back, the name in lights, and what belongs next to it. */
export const Hero = ({ back, crest, title, under, end, children }: { back: string; crest?: ReactNode; title: string; under: ReactNode; end?: ReactNode; children?: ReactNode }) => (
  <header className={s.hero} data-crest={crest ? "" : undefined}>
    <BackLink href={back} />
    <div>{crest}<h1>{title}</h1><p>{under}</p>{children}</div>
    {end}
  </header>
);

/** The last five, as five small marks: up for a win, down for a defeat. */
export const Form = ({ results }: { results: NonNullable<LeagueTableRow["form"]> }) => (
  <span className={s.form} role="img" aria-label={`Last ${results.length}: ${results.map((result) => ({ W: "won", D: "drew", L: "lost" })[result]).join(", ")}`}>
    {results.map((result, index) => <i key={index} data-result={result} />)}
  </span>
);

/** Who won it. */
export const Champion = ({ team }: { team: SportTeam }) => <p className={s.champion}><TeamBadge team={team} size={44} /><span><small>Champions</small><strong>{team.name}</strong></span></p>;
