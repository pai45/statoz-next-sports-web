"use client";

import { useState } from "react";
import { thousands, type PlayerCareer } from "@/domain/players";
import { Panel } from "./panel";
import { Switch } from "./parts";
import s from "./players.module.css";
import n from "./profile.module.css";

const short:Record<string,string> = {Matches:"M",Runs:"R","Batting average":"AVG","Bowling average":"AVG","Strike rate":"SR","Highest score":"HS",Hundreds:"100","50+ scores":"50+",Wickets:"W",Economy:"ECON","Best bowling":"BB","Five-wicket hauls":"5W"};
const disciplines = {
  Batting: ["Matches","Runs","Batting average","Highest score","Strike rate","Hundreds","50+ scores"],
  Bowling: ["Matches","Wickets","Bowling average","Best bowling","Economy","Five-wicket hauls"],
};
type Row = { name:string; sub?:string; stats:Record<string,string> };

function RecordTable({title, first, rows, columns}: {title:string; first:string; rows:Row[]; columns:string[]}) {
  if(!rows.length) return null;
  const shown = columns.filter(c=>rows.some(r=>r.stats[c]));
  return <Panel title={title}><div className={`${s.scroll} ${n.sheet}`}><table className={s.log}>
    <thead><tr><th scope="col">{first}</th>{shown.map((c,i)=><th key={c} scope="col" data-extra={i>3||undefined}><abbr title={c}>{short[c]??c}</abbr></th>)}</tr></thead>
    <tbody>{rows.map(r=><tr key={r.name+r.sub}><th scope="row"><b>{r.name}</b>{r.sub&&<small>{r.sub}</small>}</th>{shown.map((c,i)=><td key={c} data-extra={i>3||undefined}>{thousands(r.stats[c]??"–")}</td>)}</tr>)}</tbody>
  </table></div></Panel>;
}

/** A cricketer's whole career: by format, by league, and every ICC tournament. */
export function CricketCareer({career, bowler, order}: {career:PlayerCareer; bowler?:boolean; order?:number}) {
  const {formats=[],icc=[],leagues=[]} = career;
  const [discipline,setDiscipline] = useState(bowler?"Bowling":"Batting");
  const columns = disciplines[discipline as keyof typeof disciplines];
  return <section id="career" className={n.career} style={{order}}>
    <header><h2>Career</h2>{formats.some(f=>Number(f.stats.Wickets)>0)&&<Switch options={Object.keys(disciplines)} value={discipline} onChange={setDiscipline} label="Discipline"/>}</header>
    <div className={`${s.columns} ${n.columns}`} data-even={icc.length&&(formats.length||leagues.length)?true:undefined}>
      {(formats.length>0||leagues.length>0)&&<div><RecordTable title="Formats" first="Format" rows={formats} columns={columns}/>
        <RecordTable title="Leagues" first="League" rows={leagues.map(l=>({name:l.name,sub:l.years,stats:l.stats}))} columns={columns}/></div>}
      {icc.length>0&&<div><RecordTable title="ICC tournaments" first="Tournament" rows={icc.map(t=>({name:t.name,sub:t.season,stats:t.stats}))} columns={columns}/></div>}
    </div>
  </section>;
}
