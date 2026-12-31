"use client";

import { useState, type ReactNode } from "react";
import { FilterChips } from "@statoz/design-system/web";
import { competitionNames, ordinal, ratePer90, seasonTiles, statGroups, thousands, type PlayerCareer, type PlayerRank, type PlayerStandings } from "@/domain/players";
import type { Sport } from "@/domain/sports";
import { Panel } from "./panel";
import { css, Switch } from "./parts";
import s from "./players.module.css";
import n from "./profile.module.css";

const cards:Record<string,string> = {"Yellow cards":"yellow","Red cards":"red"};

/** The figures that sum a season up, and for footballers the same for every other competition this year. */
export function SeasonCard({sport, role, title, stats, whole, ranks=[], competitions=[], aside, order}: {sport:Sport; role?:string; title?:string; stats:Record<string,string>; whole?:boolean; ranks?:PlayerRank[]; competitions?:NonNullable<PlayerCareer["competitions"]>; aside?:ReactNode; order?:number}) {
  const [picked,setPicked] = useState("");
  const other = competitions.find(c=>c.name===picked);
  const tiles = other ? Object.entries(other.stats).map(([k,v])=>({stat:k,label:k==="Starts"?"Started":k,value:v})) : seasonTiles(sport,role,stats);
  const home = title?.replace(/ \d{4}.*$/,"")??"Season";
  return <Panel title={other?other.name:title} note={other?.team} aside={aside} order={order}>
    {competitions.length>0&&<FilterChips options={[home,...competitions.map(c=>c.name)]} selected={other?.name??home} onSelect={v=>setPicked(v===home?"":v)} label="Competition" accent="var(--tap)" className={n.chips}/>}
    <dl className={n.tiles} data-count={tiles.length}>{tiles.map(({stat,label,value},i)=>{
      const rank = other||whole ? undefined : ranks.find(r=>r.metric===stat&&r.place<=20);
      return <div key={stat} style={css({"--i":i})}><dt>{label}{rank&&<small data-top={rank.place<=3||undefined}>{ordinal(rank.place)}<span className="sr-only"> in {competitionNames[rank.league]}</span></small>}</dt><dd>{cards[stat]&&<i data-card={cards[stat]} aria-hidden/>}{thousands(value)}</dd></div>;
    })}</dl>
  </Panel>;
}

/** Every figure of the season as a power bar: how much of the league it beats. */
export function Performance({sport, stats, title, standings, unranked, aside, order}: {order?:number; sport:Sport; stats:Record<string,string>; title?:string; standings?:PlayerStandings; unranked?:string; aside?:ReactNode}) {
  const [mode,setMode] = useState("Total");
  const per90 = mode==="Per 90";
  const table = per90 ? standings?.rate : standings?.total;
  const groups = statGroups(sport,stats).filter(g=>g.title!=="Playing time").flatMap(g=>{
    const rows = g.stats.flatMap(([k,v])=>{
      const rate = per90?ratePer90(k,stats):undefined;
      // A percentage is the same either way; a plain count such as cards has no per-90 form.
      if(per90&&rate===undefined&&!k.includes("%")) return [];
      return [{k,v:rate===undefined?thousands(v):rate.toFixed(2),standing:rate===undefined?standings?.total[k]:table?.[k]}];
    });
    return rows.length?[{title:g.title,rows}]:[];
  });
  if(!groups.length) return null;
  return <Panel id="stats" title="Season performance" order={order} note={standings?"vs "+standings.peers:title} aside={<>{aside}{Number(stats.Minutes)>0&&<Switch options={["Total","Per 90"]} value={mode} onChange={setMode} label="Show stats as"/>}</>}>
    <div className={n.performance}>{groups.map(g=><section key={g.title}><h3>{g.title}</h3>
      <dl>{g.rows.map(({k,v,standing})=><div key={k} data-ranked={standing?true:undefined}>
        <dt>{k}</dt><dd>{v}</dd>
        {standing&&<><i aria-hidden data-tier={standing.share>=67?"high":standing.share>=34?"mid":"low"}><u style={{width:Math.max(3,standing.share)+"%"}}/></i><small data-top={standing.place>0&&standing.place<=3||undefined}>{standing.place?<>{ordinal(standing.place)}<span className="sr-only"> of {standing.of}</span></>:"–"}</small></>}
      </div>)}</dl></section>)}</div>
    {!standings&&unranked&&<p className={s.caption}>{unranked}</p>}
  </Panel>;
}
