"use client";

import { useState } from "react";

import { Switch } from "../figures";
import type { TabProps } from "../match-page";
import { Section } from "../parts";
import { Waiting } from "../side-column";
import { Drivers, climbed, gapText } from "./classification";
import s from "../match-page.module.css";

const shortNames: Record<string, string> = { Qual: "Qualifying", SS: "Sprint qualifying", SR: "Sprint", FP1: "P1", FP2: "P2", FP3: "P3" };

/** The numbers: every session's order, one at a time, and the championship. */
export function StatsTab({ match, scoreboard: { race } }: TabProps) {
  // The one that counts most is the last one run.
  const run = (race?.sessions ?? []).filter((session) => session.classification.length).reverse();
  const [shown, setShown] = useState(run[0]?.id ?? "");
  const session = run.find((entry) => entry.id === shown) ?? run[0];
  const standings = race?.standings ?? [];
  if (!session && !standings.length) return <Waiting>Results after the first session</Waiting>;
  return (
    <div className={s.grid}>
      {session ? (
        <Section title={run.length > 1 ? "Results" : shortNames[session.label] === "P1" ? "Practice 1" : shortNames[session.label] ?? session.label} wide={!standings.length}>
          {run.length > 1 ? <Switch label="Session shown" fill options={run.map((entry) => ({ id: entry.id, label: shortNames[entry.label] ?? entry.label }))} value={session.id} onChange={setShown} /> : null}
          <Drivers key={session.id} label={`${match.home.name}, ${shortNames[session.label] ?? session.label}`} rows={session.classification.map((row) => ({ id: row.driverId, position: row.position, name: row.name, color: row.color, end: gapText(row), climb: session.label === "Race" ? climbed(row) : null }))} />
        </Section>
      ) : null}
      {standings.length ? <Section title="Championship" wide={!session}><Drivers label="Drivers’ championship" rows={standings.map((row) => ({ id: row.driverId, position: row.position, name: row.name, color: row.color, end: String(row.points) }))} /></Section> : null}
    </div>
  );
}
