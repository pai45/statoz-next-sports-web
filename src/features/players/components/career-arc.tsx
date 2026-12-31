"use client";

import { useId, useState, type PointerEvent } from "react";
import type { careerArc } from "@/domain/players";
import { TeamBadge } from "@/features/matches/components/team-badge";
import { Panel } from "./panel";
import { clubTone, css, Switch } from "./parts";
import s from "./players.module.css";
import n from "./profile.module.css";

type Line = ReturnType<typeof careerArc>[number];
const tops = [2,4,6,8,10,12,16,20,24,30,40,50,60,80,100];
const units:Record<string,string> = {Points:"points a game",Rebounds:"rebounds a game",Assists:"assists a game"};

/** A smooth line that never rises above its own points. */
function curve(points:[number,number][]) {
  const count = points.length, slope = points.slice(1).map(([x,y],i)=>(y-points[i][1])/(x-points[i][0]));
  const lean = points.map((_,i)=>!i?slope[0]:i===count-1?slope[i-1]:slope[i-1]*slope[i]<=0?0:2*slope[i-1]*slope[i]/(slope[i-1]+slope[i]));
  return points.slice(1).map(([x,y],i)=>{const [px,py]=points[i], w=(x-px)/3;return `C${px+w} ${py+lean[i]*w} ${x-w} ${y-lean[i+1]*w} ${x} ${y}`;}).join("");
}

/** A career season by season, in the colours of each club. Slide along it to read any year. */
export function CareerArc({lines, rates, order}: {lines:Line[]; rates?:boolean; order?:number}) {
  const uid = useId().replace(/\W/g,"");
  const [stat,setStat] = useState(lines[0].stat);
  const [active,setActive] = useState<number|null>(null);
  const {points} = lines.find(l=>l.stat===stat) ?? lines[0];
  const count = points.length, peak = Math.max(...points.map(p=>p.value)), best = points.findIndex(p=>p.value===peak);
  const top = tops.find(t=>t>=peak*1.04) ?? Math.ceil(peak/50)*50;
  const at = active ?? best, shown = points[at];
  const x = (i:number) => (i+.5)/count*1000, y = (v:number) => 100-v/top*100;
  const path = `M0 ${y(points[0].value)}L${x(0)} ${y(points[0].value)}${curve(points.map((p,i)=>[x(i),y(p.value)]))}L1000 ${y(points[count-1].value)}`;
  // One stretch a club, broken where a player leaves and comes back.
  const runs = points.reduce<{from:number; to:number; high:number}[]>((all,p,i)=>{
    const last = all.at(-1);
    if(last&&points[last.from].badge.name===p.badge.name) { last.to=i; if(p.value>points[last.high].value) last.high=i; }
    else all.push({from:i,to:i,high:i});
    return all;
  },[]);
  const every = Math.ceil(count/6), short = (season:string) => season.replace(/^\d\d(\d\d)–/,"$1–");
  const word = rates ? units[stat] ?? stat.toLowerCase() : shown.value===1 ? stat.toLowerCase().replace(/s$/,"") : stat.toLowerCase();
  const follow = (event:PointerEvent<HTMLElement>) => { const box=event.currentTarget.getBoundingClientRect(); setActive(Math.min(count-1,Math.max(0,Math.floor((event.clientX-box.left)/box.width*count)))); };

  return <Panel title="By season" className={n.grow} order={order} aside={lines.length>1&&<Switch options={lines.map(l=>l.stat)} value={stat} onChange={v=>{setStat(v);setActive(null);}} label="Career stat"/>}>
    <p className={s.readout} aria-live="polite"><b>{shown.value}</b><span>{word}<small>{shown.badge.name} · {shown.season}</small></span>{at===best&&<em className={n.best}>Best season</em>}</p>
    <div className={n.arc}>
      <ul className={n.arcScale} aria-hidden>{[top,top/2,0].map(v=><li key={v}>{v}</li>)}</ul>
      <div className={n.arcPlot} onPointerMove={follow} onPointerDown={follow} onPointerLeave={e=>e.pointerType==="mouse"&&setActive(null)}>
        <svg viewBox="0 0 1000 100" preserveAspectRatio="none" aria-hidden key={stat}>
          {runs.map((r,i)=>{
            const tone = clubTone(points[r.from].badge.color,points[r.from].badge.secondaryColor) ?? "var(--soft)", from = r.from/count*1000, wide = (r.to-r.from+1)/count*1000;
            return <g key={i} clipPath={`url(#${uid}${i})`} style={css({"--run":tone})}>
              <clipPath id={uid+i}><rect x={from} y="-10" width={wide} height="120"/></clipPath>
              <path d={path+"V100H0Z"} data-area/><path d={path} data-line/>{i>0&&<path d={`M${from} 0V100`} data-move/>}
            </g>;
          })}
        </svg>
        {runs.map((r,i)=><span key={i} className={n.arcClub} data-tight={(r.to-r.from+1)/count<.075||undefined} style={{left:x(r.high)/10+"%",top:y(points[r.high].value)+"%"}} aria-hidden><TeamBadge team={points[r.from].badge} size={28}/></span>)}
        <i className={n.arcHead} style={css({left:x(at)/10+"%","--y":y(shown.value)+"%","--run":clubTone(shown.badge.color,shown.badge.secondaryColor)??"var(--soft)"})} aria-hidden/>
        <input type="range" min={0} max={count-1} value={at} onChange={e=>setActive(Number(e.target.value))} aria-label={`${stat} by season`} aria-valuetext={`${shown.season}, ${shown.badge.name}: ${shown.value} ${word}`}/>
      </div>
      <ol className={n.arcYears} aria-hidden>{points.map((p,i)=><li key={i} data-active={i===at||undefined}>{i%every===0&&<span>{short(p.season)}</span>}</li>)}</ol>
    </div>
  </Panel>;
}
