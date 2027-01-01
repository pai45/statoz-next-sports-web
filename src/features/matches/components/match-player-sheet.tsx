"use client";

import { useEffect, useState } from "react";

import { ChevronLeftIcon, ChevronRightIcon } from "@statoz/design-system/web";
import type { MatchDetailLineup, MatchPlayerDossier, SportTeam } from "@/domain/matches";
import { playerPath } from "@/domain/players";
import type { Sport } from "@/domain/sports";
import { usePeople } from "@/features/players/state/player-data";
import { Key, Modal } from "@/shared/ui";

import { MatchPlayerCard, type MatchPerson } from "./match-player-card";
import s from "./match-player.module.css";

/** Everybody on a team sheet, with what the feed has on them. */
export const peopleOf = (lineup: MatchDetailLineup, dossiers: MatchPlayerDossier[]): MatchPerson[] => [...lineup.players, ...lineup.substitutes].map((player) => {
  const dossier = player.playerId ? dossiers.find((one) => one.id === player.playerId) : undefined;
  // The line-up has RB where the feed has Right Back.
  return { name: player.name, id: player.playerId, number: player.number, role: dossier?.role ?? player.role, noProfile: player.noProfile, dossier };
});

/** One player of a match in a pop-up, with the rest of the side a step to either side. */
export function MatchPlayerSheet({ sport, team, people, opened, onProfile, onClose }: {
  sport: Sport;
  team: SportTeam;
  people: MatchPerson[];
  /** Who was pressed, by their place in `people`. */
  opened: number;
  /** Before leaving for somebody's own page. */
  onProfile?: (person: MatchPerson) => void;
  onClose: () => void;
}) {
  const [at, setAt] = useState(Math.max(0, opened));
  const directory = usePeople();
  const person = people[at], step = (by: number) => setAt((now) => (now + by + people.length) % people.length);
  // Somebody is in the directory once they have a page to go to.
  const known = person.id && !person.noProfile ? directory?.find((one) => one.sport === sport && one.id === person.id) : undefined;

  useEffect(() => {
    const turn = (event: KeyboardEvent) => {
      // The halves of the pitch are buttons; the arrows still turn to the next player.
      if (event.key === "ArrowLeft" || event.key === "ArrowRight") setAt((now) => (now + (event.key === "ArrowLeft" ? -1 : 1) + people.length) % people.length);
    };
    window.addEventListener("keydown", turn);
    return () => window.removeEventListener("keydown", turn);
  }, [people.length]);

  return (
    <Modal title={person.name} onClose={onClose} footer={(
      <div className={s.turn}>
        <button type="button" aria-label="Previous player" onClick={() => step(-1)}><ChevronLeftIcon size={26} aria-hidden /></button>
        {known ? <span onClickCapture={() => onProfile?.(person)}><Key href={playerPath(sport, known.id)}>Full profile</Key></span> : <span />}
        <button type="button" aria-label="Next player" onClick={() => step(1)}><ChevronRightIcon size={26} aria-hidden /></button>
      </div>
    )}>
      <MatchPlayerCard key={at} sport={sport} team={team} person={person} face={known} />
    </Modal>
  );
}
