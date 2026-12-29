"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useMemo, useRef, useState, type CSSProperties } from "react";
import { CloseIcon, FilterChips, PlusIcon, SearchField, SwapHorizIcon } from "@statoz/design-system/web";
import { callName, careerScopes, competitionNames, cricketScopes, duelGroups, duelHeadline, duelScore, findPlayers, playerPath, roleGroup, shapeOf, statsOf, type DuelRow, type PlayerSummary, type StatFile } from "@/domain/players";
import { loadPlayerData, usePlayerData } from "../state/player-data";
import { Panel } from "./panel";
import { Back, LoadFailed, Portrait, Skeleton, Sources, sports, theme } from "./identity";
import { DuelRadar } from "./radar";
import s from "./players.module.css";

type Compared = PlayerSummary & { stats: Record<string,string> };
const sides = ["a","b"] as const;
const keyOf = (p:PlayerSummary) => p.sport+"/"+p.id;
const splitName = (name:string) => {
  const [first,...rest] = name.split(" ");
  return rest.length ? [first,rest.join(" ")] : ["",first];
};
const surname = (p:PlayerSummary) => callName(p.sport,p.name);

/** Two figures with bars that grow outward from the middle, one colour a player. */
function Duel({a, b, rows, large}: {a:Compared; b:Compared; rows:DuelRow[]; large?:boolean}) {
  return <table className={s.duel} data-large={large||undefined}><thead className="sr-only"><tr><th>{a.name}</th><th>Stat</th><th>{b.name}</th></tr></thead>
    <tbody>{rows.map(({stat,left,right,lead,reach})=>{
      const cell = (side:"a"|"b", value:string, wins:-1|1) => <td data-side={side} data-behind={lead===-wins||value==="–"||undefined}><span><b>{value}</b>{reach&&<i aria-hidden><i style={{width:reach[side==="a"?0:1]+"%"}}/></i>}</span></td>;
      return <tr key={stat}>{cell("a",left,-1)}<th scope="row">{stat}</th>{cell("b",right,1)}</tr>;
    })}</tbody></table>;
}
/** Who leads more of the figures in a group. */
function Tally({rows}: {rows:DuelRow[]}) {
  const [left,right] = duelScore(rows);
  if(!left&&!right) return null;
  return <p className={s.tally}><span className="sr-only">Stats led: </span><b data-side="a" data-behind={left<right||undefined}>{left}</b><i aria-hidden/><span className="sr-only"> to </span><b data-side="b" data-behind={right<left||undefined}>{right}</b></p>;
}

export function PlayerCompare({pairs}: {pairs:[PlayerSummary,PlayerSummary][]}) {
  const params = useSearchParams();
  const [query,setQuery] = useState("");
  const [mode,setMode] = useState("Total");
  const picker = useRef<HTMLElement>(null);
  const [keyA,keyB] = [params.get("a")??"",params.get("b")??""];
  const {data:[people],failed:peopleFailed,retry:retryPeople} = usePlayerData<[PlayerSummary[]]>(keyA||keyB||query?"people":undefined);
  const byKey = useMemo(()=>new Map([...pairs.flat(),...(people??[])].map(p=>[keyOf(p),p])),[pairs,people]);
  const one = byKey.get(keyA), other = byKey.get(keyB);
  const two = other&&(!one||other.sport===one.sport)&&keyOf(other)!==keyA?other:undefined;
  const known = one??two, sport = known?.sport;
  const chosen = {a:one,b:two};
  const open = !one?"a":!two?"b":null;

  // Cricketers are compared in a format both have played, over a career when there is one.
  const shared = sport==="cricket"&&one&&two ? cricketScopes.filter(key=>one.formats?.includes(key)&&two.formats?.includes(key)) : [];
  const scope = shared.find(key=>key===params.get("format")) ?? shared[0];
  const {data:[file],failed,retry} = usePlayerData<[StatFile]>(!one||!two?undefined:sport==="cricket"?scope&&"cricket-"+scope:sport);
  const rowsOf = (rows:StatFile["rows"]|undefined, p?:PlayerSummary) => rows?.find(row=>row[0]===p?.id);
  const season = [one,two].map(p=>rowsOf(file?.rows,p)), whole = [one,two].map(p=>rowsOf(file?.career,p));
  const both = (rows:unknown[]) => rows.every(Boolean), any = (rows:unknown[]) => rows.some(Boolean);
  const spans = scope&&careerScopes.includes(scope) ? [["Career",whole],[file?.season??"",season]].filter(([,rows])=>both(rows as unknown[])||(any(rows as unknown[])&&!both(whole)&&!both(season))).map(([name])=>name as string) : [];
  const span = spans.length ? params.get("span")==="season"&&spans.includes(file?.season??"") ? file!.season! : spans[0] : "";
  const used = span==="Career"?whole:season;
  const compared = (p:PlayerSummary|undefined, i:number):Compared|undefined => p&&file&&{...p,stats:used[i]?statsOf(file,used[i]!):{}};
  const a = compared(one,0), b = compared(two,1);

  function put(values:Record<string,string|undefined>) {
    const next = new URLSearchParams(window.location.search);
    for(const [key,value] of Object.entries(values)) if(value) next.set(key,value); else next.delete(key);
    window.history.replaceState(null,"",window.location.pathname+(next.size?"?"+next:""));
  }
  function show(first?:string, second?:string) {
    put({a:first,b:second,...(first&&second?{}:{format:undefined,span:undefined})});
    setQuery("");
  }
  const choose = (side:"a"|"b", key?:string) => side==="a"?show(key,two&&keyOf(two)):show(one&&keyOf(one),key);
  const pool = (people??[]).filter(p=>p!==one&&p!==two&&(!known||p.sport===known.sport));
  const like = known ? pool.filter(p=>roleGroup(p.sport,p.role)===roleGroup(known.sport,known.role)&&(sport!=="cricket"||p.formats?.some(f=>known.formats?.includes(f)))) : [];
  const options = (query.trim() ? findPlayers(pool,query).players : like).slice(0,6);
  const seeking = Boolean(open&&(known||query.trim())&&!people);

  const timed = Boolean(a&&b&&sport==="football"&&Number(a.stats.Minutes)&&Number(b.stats.Minutes));
  const per90 = timed&&mode==="Per 90";
  const key = a&&b?duelHeadline(a.sport,a,b,per90):[];
  const groups = a&&b?duelGroups(a.sport,a,b,per90,key.map(row=>row.stat)):[];
  const [left,right] = duelScore([...key,...groups.flatMap(g=>g.rows)]);
  const shapes = file?[shapeOf(file,season[0]),shapeOf(file,season[1])]:[];
  const drawn = shapes[0]&&shapes[1]&&shapes[0].axes===shapes[1].axes;
  const from = (p:PlayerSummary) => scope&&["test","odi","t20i","t20wc","cwc","ct","wtc"].includes(scope) ? p.country : p.teams[0].team||p.country;

  return <div className={s.page} style={known&&theme(known.sport)}>
    <header className={s.heading}><Back fallback="/players"/><h1>Compare players</h1></header>
    <section className={s.faceoff} aria-label="Players" data-full={one&&two?true:undefined}><div>{sides.map(side=>{
      const p = chosen[side];
      if(!p) return <button key={side} type="button" className={s.vacant} data-side={side} onClick={()=>picker.current?.querySelector("input")?.focus()}><PlusIcon size={26}/>{side==="a"?"First player":"Second player"}</button>;
      const [first,last] = splitName(p.name);
      return <div key={side+keyOf(p)} className={s.corner} data-side={side}>
        <Portrait p={p} large/>
        <button type="button" onClick={()=>choose(side)} aria-label={"Remove "+p.name} title="Remove"><CloseIcon size={18}/></button>
        <div><h2><Link href={playerPath(p.sport,p.id)}>{first&&<>{first} </>}<b>{last}</b></Link></h2>
          <p>{from(p)}</p>
          <small>{[p.sport!=="motorsport"&&p.role,p.sport!=="cricket"&&(p.season??competitionNames[p.teams[0].league])].filter(Boolean).join(" · ")}</small></div>
      </div>;
    })}
      {one&&two&&<><i className={s.seam} aria-hidden/><button type="button" className={s.swap} onClick={()=>show(keyOf(two),keyOf(one))} aria-label="Swap sides" title="Swap sides"><SwapHorizIcon size={22}/></button></>}
    </div></section>

    {open&&<section className={s.pick} ref={picker}>
      <SearchField value={query} label="Search players to compare" placeholder={known?`Search ${sports[known.sport][0].toLowerCase()} players`:"Search players"} onFocus={()=>loadPlayerData("people")} onChange={e=>setQuery(e.target.value)} onClear={()=>setQuery("")}/>
      {peopleFailed&&<LoadFailed onRetry={retryPeople}/>}
      {seeking&&!peopleFailed&&<Skeleton kind="list"/>}
      {!!options.length&&<ul className={s.rows}>{options.map(p=><li key={keyOf(p)}><button type="button" className={s.row} style={theme(p.sport)} onClick={()=>choose(open,keyOf(p))}>
        <Portrait p={p}/><span className={s.identity}><strong>{p.name}</strong><small>{[p.teams[0].team||p.country,p.role].filter(Boolean).join(" · ")}</small></span></button></li>)}</ul>}
      {!known&&!query.trim()&&<ul className={s.pairs}>{pairs.map(([first,second],i)=><li key={keyOf(first)} style={{...theme(first.sport),"--i":i} as CSSProperties}><button type="button" onClick={()=>show(keyOf(first),keyOf(second))}>
        <span data-side="a"><Portrait p={first} large/></span><span data-side="b"><Portrait p={second} large/></span>
        <strong><b>{surname(first)}</b><i>vs</i><b>{surname(second)}</b></strong><small>{sports[first.sport][0]}</small></button></li>)}</ul>}
      {query.trim()&&people&&!options.length&&<p className={s.empty}>No players found.</p>}
    </section>}

    {one&&two&&<>
      {(shared.length>1||spans.length>1||timed)&&<div className={s.scopes} data-centred>
        {shared.length>1&&<FilterChips options={shared.map(k=>competitionNames[k])} selected={competitionNames[scope]} onSelect={name=>put({format:shared.find(k=>competitionNames[k]===name),span:undefined})} label="Format" accent="var(--sport)" className={s.miniChips}/>}
        {spans.length>1&&<FilterChips options={spans} selected={span} onSelect={v=>put({span:v==="Career"?undefined:"season"})} label="Figures from" accent="var(--sport)" className={s.miniChips}/>}
        {timed&&<FilterChips options={["Total","Per 90"]} selected={mode} onSelect={setMode} label="Show stats as" accent="var(--sport)" className={s.miniChips}/>}
      </div>}
      {failed&&<LoadFailed onRetry={retry}/>}
      {!file&&!failed&&(sport!=="cricket"||scope)&&<Skeleton kind="duel"/>}
      {sport==="cricket"&&!scope&&people&&<p className={s.empty}>{surname(one)} and {surname(two)} have no format in common.</p>}
      {a&&b&&!!key.length&&<>
        <div className={s.legend}>
          <b data-side="a">{surname(a)}</b>
          <p><strong data-side="a" data-behind={left<right||undefined}>{left}</strong><span><i aria-hidden><i data-side="a" style={{flexGrow:left}}/><i data-side="b" style={{flexGrow:right}}/></i><small>Stats led</small></span><strong data-side="b" data-behind={right<left||undefined}>{right}</strong></p>
          <b data-side="b">{surname(b)}</b></div>
        <div className={drawn?s.columns:undefined} data-duel>
          <Panel title="Key stats" note={scope?`${competitionNames[scope]} · ${span||file?.season}`:undefined}><Duel a={a} b={b} rows={key} large/></Panel>
          {drawn&&file&&<DuelRadar stats={file.axes[shapes[0]!.axes]} shapes={[shapes[0]!,shapes[1]!]} apart={a.season===b.season?"position":"league"} season={span==="Career"?file.season:undefined} names={[a.name,b.name]} per90={a.sport==="football"}/>}
        </div>
        <div className={s.statColumns} data-duels>{groups.map(g=><Panel key={g.title} title={g.title} aside={<Tally rows={g.rows}/>}><Duel a={a} b={b} rows={g.rows}/></Panel>)}</div>
        {!scope&&a.season!==b.season&&<p className={s.source}>These numbers come from different leagues or seasons.</p>}
      </>}
      {a&&b&&!key.length&&<p className={s.empty}>No numbers to compare yet.</p>}
    </>}
    <Sources cricket={!sport||sport==="cricket"}/>
  </div>;
}
