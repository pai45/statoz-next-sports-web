"use client";

import { useState } from "react";

import type { BattingLine, BowlingLine, InningsLine, MatchDetailScoreboard, SportMatch } from "@/domain/matches";

import { TeamBadge } from "../../components/team-badge";
import { Duels, Switch, TopStats, duelOf } from "../figures";
import { initialName } from "../labels";
import type { TabProps } from "../match-page";
import { Section } from "../parts";
import { Circle, ComeIn } from "../side-column";
import s from "../match-page.module.css";

/** The story of the match: how the wickets fell, and who made it. */
export function MatchTab({ match, scoreboard }: TabProps) {
  if (match.status === "scheduled") return <div className={s.grid}><ComeIn match={match} scoreboard={scoreboard} /><Circle match={match} /></div>;
  return (
    <div className={s.grid} data-story>
      <Wickets match={match} scoreboard={scoreboard} />
      <div className={s.beside}>
        <Leaders match={match} innings={scoreboard.innings ?? []} />
        <TopStats match={match} scoreboard={scoreboard} />
      </div>
      <Circle match={match} />
    </div>
  );
}

/** The over, who was out for how many, and the score it left. Both innings where there is room, one at a time on a phone. */
function Wickets({ match, scoreboard }: { match: SportMatch; scoreboard: MatchDetailScoreboard }) {
  const innings = scoreboard.worm?.innings ?? [];
  const [shown, setShown] = useState(match.status === "live" ? innings.length - 1 : 0);
  if (!innings.length) return null;
  const made = new Map((scoreboard.innings ?? []).flatMap((line) => line.batting.map((batter) => [`${line.side}${batter.name}`, batter.runs])));
  return (
    <Section title="Wickets" end={innings.length > 1 ? <div className={s.narrow}><Switch label="Innings shown" options={innings.map((entry, id) => ({ id, label: match[entry.side].shortName }))} value={shown} onChange={setShown} /></div> : null}>
      <div className={s.pair}>
        {innings.map(({ side, wickets }, index) => (
          <div key={side} data-shown={index === shown || undefined}>
            <h4><TeamBadge team={match[side]} size={26} />{match[side].shortName}</h4>
            {wickets.length ? (
              <ol className={s.falls} data-side={side} aria-label={`${match[side].name} wickets`}>
                {wickets.map((wicket) => <li key={`${wicket.ball}${wicket.player}`}><i>{wicket.over}</i><span>{initialName(wicket.player)}<b>{made.get(`${side}${wicket.player}`)}</b></span><strong>{wicket.score}</strong></li>)}
              </ol>
            ) : <p className={s.quiet}>No wickets yet</p>}
          </div>
        ))}
      </div>
    </Section>
  );
}

/** The best bat, the best ball and the biggest hitter of each side. */
function Leaders({ match, innings }: { match: SportMatch; innings: InningsLine[] }) {
  const batters = (side: "home" | "away") => innings.filter((line) => line.side === side).flatMap((line) => line.batting);
  // A side's bowlers are on the card of the innings they bowled at.
  const bowlers = (side: "home" | "away") => innings.filter((line) => line.side !== side).flatMap((line) => line.bowling);
  const bat = (side: "home" | "away") => {
    const best = [...batters(side)].sort((a, b) => b.runs - a.runs || a.balls - b.balls)[0] as BattingLine | undefined;
    return best && { name: initialName(best.name), value: `${best.runs}${best.dismissal ? "" : "*"}`, worth: best.runs };
  };
  const ball = (side: "home" | "away") => {
    const best = [...bowlers(side)].sort((a, b) => b.wickets - a.wickets || a.runs - b.runs)[0] as BowlingLine | undefined;
    return best && { name: initialName(best.name), value: `${best.wickets}/${best.runs}`, worth: best.wickets };
  };
  const six = (side: "home" | "away") => {
    const best = [...batters(side)].sort((a, b) => b.sixes - a.sixes || b.runs - a.runs)[0] as BattingLine | undefined;
    return best?.sixes ? { name: initialName(best.name), value: String(best.sixes), worth: best.sixes } : undefined;
  };
  return <Duels title="Leaders" match={match} rows={[duelOf("Runs", bat("home"), bat("away")), duelOf("Wickets", ball("home"), ball("away")), duelOf("Sixes", six("home"), six("away"))]} />;
}
