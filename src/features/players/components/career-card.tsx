"use client";

import { useState } from "react";
import { spellYears, type ClubSpell, type PlayerRecord } from "@/domain/players";
import { TeamBadge } from "@/features/matches/components/team-badge";
import { Panel } from "./panel";
import { Switch } from "./parts";
import n from "./profile.module.css";

type Head = [full:string, short:string][];
const Row = ({badge,name,sub,cells,now}: {badge:ClubSpell["badge"]; name:string; sub:string; cells:(string|undefined)[]; now?:boolean}) => <tr data-now={now||undefined}>
  <th scope="row"><span><TeamBadge team={badge} size={32}/><span><b>{name}</b><small>{sub}</small></span></span></th>{cells.map((c,i)=><td key={i}>{c??"–"}</td>)}</tr>;
const Table = ({title,head,children}: {title:string; head:Head; children:React.ReactNode}) => <table className={n.record}>
  <thead><tr><th scope="col">{title}</th>{head.map(([full,short])=><th key={full} scope="col"><abbr title={full}>{short}</abbr></th>)}</tr></thead><tbody>{children}</tbody></table>;

/** Every club and cap, or the same career year by year. */
export function CareerCard({record, keeper, nba, order}: {record:PlayerRecord; keeper:boolean; nba?:boolean; order?:number}) {
  const {clubs,national,seasons} = record;
  const byClub = nba ? "Teams" : "Clubs";
  const views = [...(clubs.length||national.length?[byClub]:[]),...(seasons.length?["Seasons"]:[])];
  const [view,setView] = useState(views[0]);
  const [all,setAll] = useState(false);
  const spells:Head = nba ? [] : keeper ? [["Matches","M"]] : [["Matches","M"],["Goals","G"]];
  const years:Head = nba ? [["Points a game","PTS"],["Rebounds a game","REB"],["Assists a game","AST"]] : keeper ? [["Starts","ST"],["Clean sheets","CS"],["Conceded","GA"]] : [["Starts","ST"],["Goals","G"],["Assists","A"]];
  const keys = nba ? ["Points","Rebounds","Assists"] : years.map(([full])=>full);
  const spell = (c:ClubSpell,i:number) => <Row key={c.name+c.years+i} badge={c.badge} name={c.name} sub={spellYears(c.years)+(c.loan?" · loan":"")} now={/(–|now)$/.test(c.years)} cells={nba?[]:[c.apps,...(keeper?[]:[c.goals])].map(v=>v===undefined?undefined:String(v))}/>;
  const rows = all ? seasons : seasons.slice(0,8);
  if(!views.length) return null;
  return <Panel id="career" title="Career" order={order} aside={views.length>1&&<Switch options={views} value={view} onChange={setView} label="Career by"/>}>
    {view===byClub ? <>
      {!!clubs.length&&<Table title={nba?"Teams":"Clubs, league only"} head={spells}>{clubs.map(spell)}</Table>}
      {!!national.length&&<Table title="National team" head={spells}>{national.map(spell)}</Table>}
    </> : <>
      <Table title={nba?"Regular season":"League only"} head={years}>{rows.map((r,i)=><Row key={r.season+r.team+i} badge={r.badge} name={r.season} sub={r.team} cells={keys.map(k=>r.stats[k])}/>)}</Table>
      {seasons.length>rows.length&&<button type="button" className={n.more} onClick={()=>setAll(true)}>All {seasons.length} seasons</button>}
    </>}
  </Panel>;
}
