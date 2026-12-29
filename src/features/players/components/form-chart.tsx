"use client";

import { useState, type CSSProperties } from "react";
import { FilterChips } from "@statoz/design-system/web";
import { counted, matchFigure, ordinal, shortDate, type FormSeries, type PlayerMatch } from "@/domain/players";
import type { Sport } from "@/domain/sports";
import { Panel } from "./panel";
import s from "./players.module.css";

export const results:Record<string,string> = {W:"Won",L:"Lost",D:"Drew"};
/** Broadcast codes, so Austria and Australia stay apart. */
const raceCodes:Record<string,string> = {Australian:"AUS",Austrian:"AUT",Chinese:"CHN",Japanese:"JPN",Monaco:"MON",British:"GBR",Dutch:"NED","Barcelona-Catalunya":"CAT",Hungarian:"HUN",Belgian:"BEL",Italian:"ITA",Canadian:"CAN",Miami:"MIA"};
export function opponentCode(m:PlayerMatch) {
  const [home,away] = m.title.split(" vs ");
  return away ? (m.home?away:home) : raceCodes[m.title.replace(/ GP$/,"")] ?? m.title.slice(0,3).toUpperCase();
}
export function fixtureName(m:PlayerMatch) {
  // NBA fans say Lakers, not Los Angeles Lakers.
  const name = m.league==="nba" ? m.opponent?.match(/Trail Blazers$|\S+$/)?.[0] : m.opponent;
  return name ? (m.home?"vs ":"at ")+name : m.title;
}

/** One stat over the last matches. The readout follows the pointer or focus and rests on the latest match. */
export function FormChart({sport, series, order}: {sport:Sport; series:FormSeries[]; order?:number}) {
  const useful = series.find(x=>x.points.filter(p=>p.value).length>=3) ?? series[0];
  const [stat,setStat] = useState(useful.stat);
  const [active,setActive] = useState<number|null>(null);
  const {points,average} = series.find(x=>x.stat===stat) ?? useful;
  const places = sport==="motorsport";
  const top = Math.max(places?22:1,...points.map(p=>p.value??0));
  const at = active ?? points.length-1;
  const shown = points[at];
  const figure = (i:number) => {
    const {match,value} = points[i];
    return value===undefined ? "–" : places ? ordinal(value) : matchFigure(sport,match,stat);
  };
  // A finishing place counts down: first sits at the top.
  const height = (value:number) => places ? 100*(top-value)/(top-1) : 100*value/top;
  // Two innings of one match are two bars.
  const unit = places ? "races" : points.some(p=>p.match.id.includes("/")) ? "innings" : "matches";
  const averageText = average.toFixed(1).replace(/\.0$/,"");

  return <Panel title={`Last ${points.length} ${unit}`} order={order}
    aside={series.length>1?<FilterChips options={series.map(x=>x.stat)} selected={stat} label="Chart stat" onSelect={setStat} accent="var(--sport)" className={s.miniChips}/>:undefined}>
    <p className={s.readout} aria-live="polite"><b>{figure(at)}</b><span>{counted(figure(at),stat)}<small>{fixtureName(shown.match)} · {shortDate(shown.match.date)}{shown.match.score?" · "+shown.match.score:""}</small></span><em>Avg {averageText}</em></p>
    <div className={s.form} data-places={places||undefined} onPointerLeave={()=>setActive(null)}>
      <i className={s.average} style={{bottom:height(average)+"%"}} aria-hidden/>
      {points.map((p,i)=><button key={p.match.id} type="button" className={s.bar} style={{"--i":i} as CSSProperties} data-active={i===at||undefined}
        aria-label={`${fixtureName(p.match)}, ${shortDate(p.match.date)}: ${figure(i)} ${stat.toLowerCase()}${p.match.result?", "+results[p.match.result].toLowerCase():""}`}
        onPointerEnter={()=>setActive(i)} onFocus={()=>setActive(i)} onBlur={()=>setActive(null)} onClick={()=>setActive(i)}>
        {p.value===undefined?null:places
          ?<i className={s.dot} style={{bottom:height(p.value)+"%"}}/>
          :<i className={s.column} data-zero={!p.value||undefined} style={{height:height(p.value)+"%"}}/>}
      </button>)}
    </div>
    <ul className={s.formAxis} aria-hidden>{points.map(({match:m},i)=><li key={m.id} data-active={i===at||undefined}><span>{opponentCode(m)}</span>{m.result&&<i data-result={m.result}>{m.result}</i>}</li>)}</ul>
  </Panel>;
}
