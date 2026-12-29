"use client";

import { useState, type CSSProperties, type ReactNode } from "react";
import { FilterChips } from "@statoz/design-system/web";
import { competitionNames, ordinal, ratePer90, statGroups, thousands, type PlayerRank, type PlayerStandings } from "@/domain/players";
import type { Sport } from "@/domain/sports";
import { Panel } from "./panel";
import s from "./players.module.css";

/** The figures that sum a season up. A line under each shows how much of the league it beats. */
export function SeasonTiles({title, stats, ranks, standings, action, onAction, aside, order}: {title?:string; stats:[string,string][]; ranks:PlayerRank[]; standings?:PlayerStandings; action?:string; onAction?:()=>void; aside?:ReactNode; order?:number}) {
  return <Panel title={title} action={action} onAction={onAction} aside={aside} order={order}>
    <dl className={s.tiles}>{stats.map(([k,v],i)=>{
      const rank = ranks.find(r=>r.metric===k), share = standings?.total[k]?.share;
      return <div key={k} style={{"--i":i} as CSSProperties}><dt>{k}{rank&&rank.place<=20&&<small data-top={rank.place<=3||undefined}>{ordinal(rank.place)}<span className="sr-only"> in {competitionNames[rank.league]}</span></small>}</dt><dd>{thousands(v)}</dd>{!!share&&<i aria-hidden style={{width:share+"%"}}/>}</div>;
    })}</dl>
  </Panel>;
}

/** Every figure with its place among peers, as a total or per 90 minutes. */
export function StatList({sport, stats, title, standings, unranked, aside}: {sport:Sport; stats:Record<string,string>; title?:string; standings?:PlayerStandings; unranked?:string; aside?:ReactNode}) {
  const [mode,setMode] = useState("Total");
  const per90 = mode==="Per 90";
  const table = per90 ? standings?.rate : standings?.total;
  const groups = statGroups(sport,stats).flatMap(g=>{
    const rows = g.stats.flatMap(([k,v])=>{
      const rate = per90?ratePer90(k,stats):undefined;
      // A percentage is the same either way; a plain count such as starts has no per-90 form.
      if(per90&&rate===undefined&&!k.includes("%")) return [];
      return [{k,v:rate===undefined?thousands(v):rate.toFixed(2),standing:rate===undefined?standings?.total[k]:table?.[k]}];
    });
    return rows.length?[{title:g.title,rows}]:[];
  });
  return <>
    <div className={s.listHead}><h2>{title?.replace("–","\u2060–\u2060")}{standings&&<small>vs {standings.peers}</small>}</h2>
      {aside}
      {Number(stats.Minutes)>0&&<FilterChips options={["Total","Per 90"]} selected={mode} onSelect={setMode} label="Show stats as" accent="var(--sport)" className={s.miniChips}/>}
    </div>
    {!standings&&unranked&&<p className={s.note}>{unranked}</p>}
    <div className={s.statColumns}>{groups.map(g=><Panel key={g.title} title={g.title}>
      <dl className={s.statList}>{g.rows.map(({k,v,standing})=><div key={k} data-ranked={standing?true:undefined}>
        <dt>{k}</dt><dd>{v}</dd>
        {standing&&<><i aria-hidden><i style={{width:Math.max(2,standing.share)+"%"}}/></i><small data-top={standing.place>0&&standing.place<=3||undefined}>{standing.place?<>{ordinal(standing.place)}<span className="sr-only"> of {standing.of}</span></>:"–"}</small></>}
      </div>)}</dl>
    </Panel>)}</div>
  </>;
}
