"use client";

import { useState } from "react";
import { FilterChips, MedalIcon } from "@statoz/design-system/web";
import { thousands, type PlayerCareer } from "@/domain/players";
import { Panel } from "./panel";
import s from "./players.module.css";

const short:Record<string,string> = {Starts:"ST",Goals:"G",Assists:"A",Shots:"SH","Clean sheets":"CS",Saves:"SV",Conceded:"GA",Games:"GP",Minutes:"MIN",Points:"PTS",Rebounds:"REB",
  Matches:"M",Runs:"R","Batting average":"AVG","Bowling average":"AVG","Strike rate":"SR","Highest score":"HS",Hundreds:"100","50+ scores":"50+",Wickets:"W",Economy:"ECON","Best bowling":"BB","Five-wicket hauls":"5W"};
const disciplines = {
  Batting: ["Matches","Runs","Batting average","Highest score","Strike rate","Hundreds","50+ scores"],
  Bowling: ["Matches","Wickets","Bowling average","Best bowling","Economy","Five-wicket hauls"],
};
type Discipline = keyof typeof disciplines;
type Row = { key:string; name:string; sub?:string; stats:Record<string,string> };

function RecordTable({first, rows, total, nba, columns}: {first:string; rows:Row[]; total?:Record<string,string>; nba?:boolean; columns?:string[]}) {
  const shown = columns?.filter(c=>rows.some(r=>r.stats[c])) ?? [...new Set(rows.flatMap(r=>Object.keys(r.stats)))];
  const cells = (stats:Record<string,string>) => shown.map((c,i)=><td key={c} data-extra={i>3||undefined}>{thousands(stats[c]??"–")}</td>);
  return <div className={s.scroll}><table className={s.log}>
    <thead><tr><th scope="col">{first}</th>{shown.map((c,i)=><th key={c} scope="col" data-extra={i>3||undefined}><abbr title={c}>{nba&&c==="Assists"?"AST":short[c]??c}</abbr></th>)}</tr></thead>
    <tbody>{rows.map(r=><tr key={r.key}><th scope="row"><b>{r.name}</b>{r.sub&&<small>{r.sub}</small>}</th>{cells(r.stats)}</tr>)}</tbody>
    {total&&<tfoot><tr><th scope="row">Career</th>{cells(total)}</tr></tfoot>}
  </table></div>;
}
/** Adds up seasons of counts; averages come with their own total from ESPN. */
function sum(rows:{stats:Record<string,string>}[]) {
  const total:Record<string,string> = {};
  for(const {stats} of rows) for(const [k,v] of Object.entries(stats)) total[k] = String(Number(total[k]??0)+(Number(v)||0));
  return total;
}

/** What a tournament came to for this player, in the figure they are picked for. */
export function IccBrief({icc, bowler}: {icc:NonNullable<PlayerCareer["icc"]>; bowler:boolean}) {
  return <ul className={s.honours}>{[...icc].sort((a,b)=>b.season.localeCompare(a.season)).slice(0,4).map(t=>{
    const [stat,value] = bowler ? ["wickets",t.stats.Wickets??"0"] : ["runs",t.stats.Runs??"0"];
    return <li key={t.name+t.season}><span>{t.name}<small>{t.season}</small></span><em><b>{value}</b> {value==="1"?stat.slice(0,-1):stat}</em></li>;
  })}</ul>;
}

export function Career({career, details, nba, bowler}: {career?:PlayerCareer; details:[string,string][]; nba?:boolean; bowler?:boolean}) {
  const {seasons=[],totals,teams=[],honours=[],competitions=[],formats=[],icc=[],leagues=[]} = career??{};
  const [discipline,setDiscipline] = useState<Discipline>(bowler?"Bowling":"Batting");
  const countries = teams.filter(t=>t.national), clubs = teams.filter(t=>!t.national);
  const years = (name:string) => teams.find(t=>t.name===name)?.years;
  // Football reads club by club, the way fans remember it; the NBA season by season.
  const byClub = nba ? [] : [...new Set(seasons.map(x=>x.team))].map(team=>({key:team??"",name:team??"",sub:team&&years(team),stats:sum(seasons.filter(x=>x.team===team))}));
  const listed = nba ? clubs : clubs.filter(t=>!byClub.some(c=>c.name===t.name));
  const records = ([["Formats","Format",formats.map(f=>({key:f.name,name:f.name,stats:f.stats}))],
    ["ICC tournaments","Tournament",icc.map(t=>({key:t.name+t.season,name:t.name,sub:t.season,stats:t.stats}))],
    ["Leagues","League",leagues.map(l=>({key:l.name,name:l.name,sub:l.years,stats:l.stats}))]] as [string,string,Row[]][]).filter(([,,rows])=>rows.length);
  const bowls = formats.some(f=>Number(f.stats.Wickets)>0);
  return <>
    {!!records.length&&bowls&&<FilterChips label="Discipline" className={s.chips} options={Object.keys(disciplines)} selected={discipline} accent="var(--sport)" onSelect={v=>setDiscipline(v as Discipline)}/>}
    <div className={s.columns} data-even={records.length?true:undefined}>
    <div>
      {records.filter((_,i)=>i!==1).map(([title,first,rows])=><Panel key={title} title={title}><RecordTable first={first} rows={rows} columns={disciplines[discipline]}/></Panel>)}
      {!!competitions.length&&<Panel title="By competition"><RecordTable first="Competition" rows={competitions.map(c=>({key:c.name+c.team,name:c.name,sub:c.team,stats:c.stats}))}/></Panel>}
      {byClub.length>1&&<Panel title="Clubs" note="League matches"><RecordTable first="Club" rows={byClub} total={sum(seasons)}/></Panel>}
      {!!seasons.length&&<Panel title="Season by season" note={nba?undefined:"League matches"}><RecordTable nba={nba} first="Season" rows={seasons.map(x=>({key:x.season+x.team,name:x.season,sub:x.team,stats:x.stats}))} total={nba&&seasons.length>1?totals:undefined}/></Panel>}
    </div>
    <div>
      {records.filter((_,i)=>i===1).map(([title,first,rows])=><Panel key={title} title={title}><RecordTable first={first} rows={rows} columns={disciplines[discipline]}/></Panel>)}
      {!!honours.length&&<Panel title="Honours"><ul className={s.honours}>{honours.map(h=><li key={h.name}><MedalIcon size={18}/><b>{h.count}</b><span>{h.name}<small>{h.seasons.slice(0,6).join(", ")}{h.seasons.length>6?` +${h.seasons.length-6}`:""}</small></span></li>)}</ul></Panel>}
      {([[byClub.length>1?"Other clubs":"Teams",listed],["National teams",countries]] as const).map(([title,list])=>!!list.length&&<Panel key={title} title={title}><ol className={s.clubs}>{list.map(t=><li key={t.name+t.years} data-now={t.years.endsWith("now")||undefined}><b>{t.name}</b><span>{t.years}</span></li>)}</ol></Panel>)}
      {!!details.length&&<Panel title="Details"><dl className={s.bio}>{details.map(([k,v])=><div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl></Panel>}
    </div>
  </div></>;
}
