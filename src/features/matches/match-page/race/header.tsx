"use client";

import { motorsportWeekendFor } from "@/mocks/matches";
import { publicAsset } from "@/shared/config";

import { readableOnDark } from "../../components/football-momentum-chart";
import { raceName } from "../../short-names";
import { HeroTop, useKickoff } from "../hero";
import type { HeaderProps, TabProps } from "../match-page";
import { css } from "../parts";
import { gapText, orderNow } from "./classification";
import s from "../match-page.module.css";

/** The circuit itself, lit up, with the start time over it, and the first three home under it. */
export function RaceHeader({ match, scoreboard, innerRef }: HeaderProps) {
  const kickoff = useKickoff(match);
  const weekend = motorsportWeekendFor(match);
  const session = weekend?.sessions.find((entry) => entry.fixtureId === match.id);
  const podium = orderNow(match, scoreboard.race).slice(0, 3);
  return (
    <header ref={innerRef} className={s.hero} data-race>
      <HeroTop league={scoreboard.intel.competition} day={kickoff.day} />
      <div className={s.track}>
        {weekend?.track ? <span className={s.outline} aria-hidden="true" style={css({ "--track": `url("${publicAsset(weekend.track)}")` })} /> : null}
        <h2>{match.home.name}</h2>
        {match.status === "scheduled" ? <strong className={s.kick} aria-label={`Starts at ${kickoff.time}`}><time dateTime={match.kickoff}>{kickoff.time}</time></strong>
          : <span className={s.status}>{match.status === "live" ? <><i /><span>{session?.label ?? "Live"}</span>{match.liveMinute == null ? null : <span>{match.liveMinute}′</span>}</> : "Finished"}</span>}
      </div>
      {podium.length === 3 ? (
        <ol className={s.home3} aria-label={match.status === "live" ? "Fastest three" : "First three"}>
          {podium.map((row) => (
            <li key={row.driverId} data-place={row.position} style={css({ "--team": readableOnDark(row.color) })}>
              <b>{row.position}</b><strong>{row.name}</strong><em>{gapText(row)}</em>
            </li>
          ))}
        </ol>
      ) : null}
    </header>
  );
}

/** The race in one line, for the bar. */
export function RaceSlim({ match }: TabProps) {
  const kickoff = useKickoff(match);
  return <b>{raceName(match.home.name)}{match.status === "scheduled" ? ` ${kickoff.time}` : ""}</b>;
}
