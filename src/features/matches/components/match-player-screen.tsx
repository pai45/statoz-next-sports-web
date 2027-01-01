"use client";

import Link from "next/link";

import type { MatchPlayerDossier, SportMatch } from "@/domain/matches";
import { playerPath } from "@/domain/players";
import type { Face } from "@/features/players/components/face";
import { publicAsset } from "@/shared/config";
import { BackLink, Key, Page } from "@/shared/ui";

import { kitColors } from "../match-page/colors";
import { shortTeamName } from "../short-names";
import { readableOnDark } from "./football-momentum-chart";
import { MatchPlayerCard } from "./match-player-card";
import s from "./match-player.module.css";

/** The same card as the pop-up in a match, for somebody who was sent a link to it. */
export function MatchPlayerScreen({ match, player, face, profile }: { match: SportMatch; player: MatchPlayerDossier; face?: Face; /** They have a page of their own. */ profile: boolean }) {
  const team = player.teamId === match.away.id ? match.away : match.home;
  const [main = "#2878ff", second = main] = kitColors(team).map(readableOnDark), runs = (score?: string | number) => String(score ?? 0).replace(/ \(.*/, "");
  const score = match.status === "scheduled" ? "v" : `${runs(match.homeScore)}–${runs(match.awayScore)}`;
  return (
    <Page scene={{ picture: publicAsset(`/assets/backgrounds/hub/${match.sport}-wide.svg`), left: main, right: second }}>
      <header className={s.head}>
        <BackLink href={`/matches/${match.id}`} label="Back to the match" />
        <div><h1>{player.name}</h1><Link href={`/matches/${match.id}`}>{shortTeamName(match.sport, match.home)} {score} {shortTeamName(match.sport, match.away)}</Link></div>
      </header>
      <MatchPlayerCard sport={match.sport} team={team} person={{ name: player.name, id: player.id, number: player.number, role: player.role, dossier: player }} face={face} />
      {profile ? <p className={s.foot}><Key href={playerPath(match.sport, player.id)}>Full profile</Key></p> : null}
    </Page>
  );
}
