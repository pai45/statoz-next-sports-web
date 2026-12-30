"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";

import type { F1RaceReport, MotorsportWeekend, SportMatch } from "@/domain/matches";
import { isRetired } from "@/domain/predictions";
import { matchById, motorsportWeekendFor } from "@/mocks/matches";

import { readableOnDark } from "../../components/football-momentum-chart";
import { motorsportSessionStatus, sessionForWeekend, weekendScheduleId } from "../../motorsport-weekend";
import { useBrowserTimeZone } from "../../use-browser-time-zone";
import type { TabProps } from "../match-page";
import { Section, css } from "../parts";
import { Circle, Waiting } from "../side-column";
import { Drivers, climbed, gapText, orderNow } from "./classification";
import s from "../match-page.module.css";

/** The story of the weekend: how the race went or where they start, the sessions, and the circuit. */
export function MatchTab({ match, scoreboard: { race } }: TabProps) {
  const weekend = motorsportWeekendFor(match);
  const grid = match.status === "scheduled" ? race?.sessions.find((session) => session.label === "Qual")?.classification ?? [] : [];
  const lead = match.status === "finished" && race ? <Facts report={race} />
    : match.status === "live" ? <Order match={match} report={race} />
    : grid.length ? <Grid cars={grid} /> : null;
  // A weekend of this one race has nothing to list, so it says where it is.
  const sessions = weekend && weekend.sessions.length > 1 ? <Weekend weekend={weekend} currentId={match.id} /> : null;
  // Ten cars in order stand as tall as the other two panels together.
  const beside = match.status === "live" && lead;
  const track = race ? <Track match={match} report={race} wide={Boolean(lead) && !beside} /> : null;
  return (
    <div className={s.grid}>
      {lead}
      {beside ? <div className={s.beside}>{sessions}{track}</div> : <>{sessions}{track}</>}
      {!sessions && !race && weekend?.circuit ? <Waiting>{weekend.circuit}</Waiting> : null}
      <Circle match={match} />
    </div>
  );
}

/** What made the race: who started first, who won the most places, the quickest lap, and who never got home. */
function Facts({ report }: { report: F1RaceReport }) {
  const quickest = report.race.filter((row) => row.fastestLap).sort((a, b) => a.fastestLap!.localeCompare(b.fastestLap!))[0];
  const gain = report.biggestGain, out = report.race.filter(isRetired).length;
  const facts = [
    report.pole && { label: "Pole", value: report.pole.name, color: report.pole.color },
    gain && (climbed(gain) ?? 0) > 0 && { label: "Biggest climb", value: gain.name, end: `${gain.grid} → ${gain.position}`, color: gain.color },
    quickest && { label: "Fastest lap", value: quickest.name, end: quickest.fastestLap, color: quickest.color },
    { label: "Retired", value: String(out) },
  ].filter((fact) => fact != null && fact !== false && typeof fact === "object") as Array<{ label: string; value: string; end?: string; color?: string }>;
  return (
    <Section title="The race">
      <dl className={s.facts}>
        {facts.map((fact) => <div key={fact.label} style={css({ "--team": fact.color ? readableOnDark(fact.color) : "#56657f" })}><dt>{fact.label}</dt><dd>{fact.value}{fact.end ? <span>{fact.end}</span> : null}</dd></div>)}
      </dl>
    </Section>
  );
}

function Order({ match, report }: { match: SportMatch; report?: F1RaceReport }) {
  const rows = orderNow(match, report);
  return rows.length ? <Section title="Order"><Drivers label="The order now" short rows={rows.map((row) => ({ id: row.driverId, position: row.position, name: row.name, color: row.color, end: gapText(row) }))} /></Section> : null;
}

const firstCars = 10;

/** The starting grid as the cars line up: two by two, the odd places a length ahead. */
function Grid({ cars }: { cars: F1RaceReport["race"] }) {
  const [all, setAll] = useState(false);
  return (
    <Section title="Starting grid">
      <ol className={s.cars}>
        {cars.slice(0, all ? undefined : firstCars).map((car) => <li key={car.driverId} style={css({ "--team": readableOnDark(car.color) })}><b>{car.position}</b><span>{car.name}</span></li>)}
      </ol>
      {!all && cars.length > firstCars ? <button type="button" className={s.more} onClick={() => setAll(true)}>All {cars.length}</button> : null}
    </Section>
  );
}

/** Every session of the weekend: who came first, or when it starts. */
function Weekend({ weekend, currentId }: { weekend: MotorsportWeekend; currentId: string }) {
  const timeZone = useBrowserTimeZone();
  const place = useRef<HTMLDivElement>(null);
  // A link from the home page asks for the schedule itself.
  useEffect(() => { if (window.location.hash === `#${weekendScheduleId}`) place.current?.scrollIntoView({ block: "center" }); }, []);
  const when = (iso: string) => new Intl.DateTimeFormat("en-GB", { weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", hourCycle: "h23", timeZone }).format(new Date(iso)).replace(/, (?=\d\d:)/, " · ").replace(",", "");
  return (
    <div ref={place} id={weekendScheduleId} className={s.holder}>
      <Section title="Weekend" end={weekend.status ? <span className={s.quiet}>{motorsportSessionStatus(weekend.status)}</span> : null}>
        <ol className={s.sessions}>
          {weekend.sessions.map((entry) => {
            const session = sessionForWeekend(weekend, entry);
            const href = session.fixtureId && session.fixtureId !== currentId && matchById(session.fixtureId) ? `/matches/${session.fixtureId}` : null;
            const said = session.status === "live" ? <em data-live><i />Live</em>
              : session.status === "finished" ? <em>{session.result?.headline.split(" · ").at(-1) ?? "Finished"}</em>
              : session.status === "scheduled" && session.startsAt ? <time dateTime={session.startsAt}>{when(session.startsAt)}</time>
              : <em>{session.status === "scheduled" ? "To be set" : motorsportSessionStatus(session.status)}</em>;
            const row = <><strong>{session.label}</strong>{said}</>;
            return <li key={session.id} data-state={session.status} data-here={session.fixtureId === currentId || undefined}>{href ? <Link href={href}>{row}</Link> : <div>{row}</div>}</li>;
          })}
        </ol>
      </Section>
    </div>
  );
}

/** The circuit in four figures, on the way to its map. */
function Track({ match, report: { circuit }, wide }: { match: SportMatch; report: F1RaceReport; wide: boolean }) {
  const figures = [[String(circuit.laps), "Laps"], [circuit.lengthKm.toFixed(1), "km a lap"], [String(circuit.turns), "Turns"], [circuit.lapRecord, "Lap record"]];
  return (
    <Section title={circuit.fullName} wide={wide} end={<Link className={s.link} href={`/matches/${match.id}/track`}>Track map</Link>}>
      <dl className={s.tiles}>{figures.map(([value, label]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>
    </Section>
  );
}
