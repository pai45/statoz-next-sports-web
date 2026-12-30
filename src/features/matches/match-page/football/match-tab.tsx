"use client";

import { useState } from "react";

import type { MatchDetailCommentary, MatchDetailScoreboard, SportMatch } from "@/domain/matches";

import { minuteText, shirtNames } from "../labels";
import { keyMoments } from "./moments";
import { Section } from "../parts";
import { Circle, ComeIn } from "../side-column";
import { Form, TopStats } from "../figures";
import s from "../match-page.module.css";

/** The story of the match: what happened, the three figures that matter, and how the sides came into it. */
export function MatchTab({ match, scoreboard }: { match: SportMatch; scoreboard: MatchDetailScoreboard }) {
  if (match.status === "scheduled") {
    return <div className={s.grid}><ComeIn match={match} scoreboard={scoreboard} /><Circle match={match} /></div>;
  }
  return (
    <div className={s.grid} data-story>
      <Moments match={match} scoreboard={scoreboard} />
      <div className={s.beside}>
        <TopStats match={match} scoreboard={scoreboard} />
        <Form match={match} scoreboard={scoreboard} />
      </div>
      <Circle match={match} />
    </div>
  );
}

/** Goals and red cards, one short row each. The whole commentary is behind the switch. */
function Moments({ match, scoreboard }: { match: SportMatch; scoreboard: MatchDetailScoreboard }) {
  const [all, setAll] = useState(false);
  const { commentary } = scoreboard;
  const nameOf = shirtNames(scoreboard);
  const story = keyMoments(match, scoreboard);
  // Half time only parts two things that happened, and the score above already says it is over.
  const played = story.filter((row, index) => row.kind !== "break" || (/half/i.test(row.label) && [story.slice(0, index), story.slice(index + 1)].every((part) => part.some((other) => other.kind !== "break"))));
  // The latest is what a live match is opened for; a finished one reads from the start.
  const rows = match.status === "live" ? [...played].reverse() : played;
  return (
    <Section title={all ? "Commentary" : "Key moments"} end={commentary.length ? (
      <div className={s.switch} role="group" aria-label="Events shown">
        <button type="button" aria-pressed={!all} onClick={() => setAll(false)}>Key</button>
        <button type="button" aria-pressed={all} onClick={() => setAll(true)}>All</button>
      </div>
    ) : null}>
      {all ? <Commentary lines={commentary} /> : rows.length ? (
        <ol className={s.moments}>
          {rows.map((row, index) => {
            if (row.kind === "break") return <li key={index} className={s.break} aria-label={row.label}><span aria-hidden="true">HT</span></li>;
            return (
              <li key={index} className={s.moment} data-plate={row.kind === "goal" || undefined} data-kind={row.kind} data-side={row.side}>
                <span className={s.who}>
                  {row.kind === "red" ? <i data-card="red" role="img" aria-label="Red card" /> : null}
                  <strong>{nameOf(row.player)}{row.how ? <small> ({row.how})</small> : null}</strong>
                </span>
                <span className={s.min}>{minuteText(row.minute)}</span>
                {row.kind === "goal" ? <b className={s.now}>{row.score}</b> : null}
              </li>
            );
          })}
        </ol>
      ) : <p className={s.quiet}>{match.status === "live" ? "No goals yet" : "No goals"}</p>}
    </Section>
  );
}

const firstLines = 10;

function Commentary({ lines }: { lines: MatchDetailCommentary[] }) {
  const [count, setCount] = useState(firstLines);
  return (
    <>
      <ol className={s.comment}>
        {[...lines].reverse().slice(0, count).map((line, index) => <li key={`${line.sequence ?? index}-${index}`}><b>{/^\d/.test(line.minute) ? minuteText(line.minute) : ""}</b><span>{line.text}</span></li>)}
      </ol>
      {count < lines.length ? <button type="button" className={s.more} onClick={() => setCount(count + 40)}>More</button> : null}
    </>
  );
}
