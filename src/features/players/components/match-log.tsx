"use client";

import Link from "next/link";
import { useState } from "react";
import { ChevronLeftIcon, ChevronRightIcon } from "@statoz/design-system/web";
import type { SportTeam } from "@/domain/matches";
import { matchColumns, matchFigure, shortDate, type gameNotes, type Player, type PlayerMatch } from "@/domain/players";
import { TeamBadge } from "@/features/matches/components/team-badge";
import { fixtureName, opponentCode, results } from "./form-chart";
import { Panel } from "./panel";
import s from "./players.module.css";
import n from "./profile.module.css";

export type Crests = Record<string,SportTeam>;
const page = 10;

/** Match by match, one column per stat, ten at a time. Rows with a report in the app open it. */
export function MatchLog({player:p, matches, crests, notes={}, title, order}: {player:Pick<Player,"id"|"sport"|"role">; matches:PlayerMatch[]; crests:Crests; notes?:ReturnType<typeof gameNotes>; title:string; order?:number}) {
  const [from,setFrom] = useState(0);
  const all = matchColumns(p.sport,p.role);
  // A column nobody would miss: nothing in it all season.
  const columns = all.filter((c,i)=>i<(p.sport==="cricket"?2:3)||matches.some(m=>m.line?.[c.stat]));
  const wide = p.sport==="cricket"?3:2;
  const lined = matches.some(m=>m.line), scored = matches.some(m=>m.result||m.score);
  const timed = matches.some(m=>notes[m.id]?.minutes!=null), placed = matches.some(m=>notes[m.id]?.spot);
  const shown = matches.slice(from,from+page);
  return <Panel id="matches" title={title} order={order} aside={matches.length>page&&<nav className={n.pager} aria-label="Matches">
    <button type="button" disabled={!from} onClick={()=>setFrom(from-page)} aria-label="Newer matches"><ChevronLeftIcon size={20}/></button>
    <span aria-live="polite">{from+1}–{from+shown.length} <i>of {matches.length}</i></span>
    <button type="button" disabled={from+page>=matches.length} onClick={()=>setFrom(from+page)} aria-label="Older matches"><ChevronRightIcon size={20}/></button></nav>}>
    <div className={`${s.scroll} ${n.games}`}><table className={s.log}>
    <thead><tr><th scope="col">{p.sport==="motorsport"?"Race":"Match"}</th>{scored&&<th scope="col">Result</th>}{timed&&<th scope="col"><abbr title="Minutes">MIN</abbr></th>}{placed&&<th scope="col" data-extra><abbr title="Position">POS</abbr></th>}
      {lined?columns.map((c,i)=><th key={c.stat} scope="col" data-extra={i>wide||undefined}><abbr title={c.stat} data-card={c.stat==="Yellow cards"?"yellow":c.stat==="Red cards"?"red":undefined}>{c.short}</abbr></th>):<th scope="col">Stats</th>}<td className={s.go}/></tr></thead>
    <tbody>{shown.map(m=>{
      const crest = crests[opponentCode(m)], note = notes[m.id];
      const href = m.archive ? undefined : `/matches/${m.id}`+(m.box?"?report=BOX+SCORE#stats":"/players/"+p.id);
      return <tr key={m.id}>
        <th scope="row"><span className={s.fixture}>{crest&&<TeamBadge team={crest} size={28}/>}<span>
          {href?<Link href={href} prefetch={false}>{fixtureName(m)}</Link>:<b>{fixtureName(m)}</b>}
          <small>{shortDate(m.date)}{m.partial?" · Partial":""}</small></span></span></th>
        {scored&&<td><span className={s.outcome}>{m.result&&<i data-result={m.result} role="img" aria-label={results[m.result]}>{m.result}</i>}{m.score}</span></td>}
        {timed&&<td>{note?.minutes??"–"}</td>}{placed&&<td data-extra data-none={!note?.spot||undefined}>{note?.spot??(note?.minutes!=null?"SUB":"–")}</td>}
        {lined?columns.map((c,i)=>{const v=matchFigure(p.sport,m,c.stat);return <td key={c.stat} data-extra={i>wide||undefined} data-none={["0","–","0-0"].includes(v)||undefined}>{v}</td>;}):<td>{m.summary}</td>}
        <td className={s.go}>{href&&<ChevronRightIcon size={16} aria-hidden/>}</td>
      </tr>;
    })}</tbody>
  </table></div></Panel>;
}
