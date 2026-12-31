"use client";

import { useEffect, useMemo, useRef, useState, type MouseEvent } from "react";
import { ChevronLeftIcon, ChevronRightIcon, FilterChips } from "@statoz/design-system/web";
import { courtFilters, courtShots, courtZones, heatGrid, pitchFilters, pitchShots, shortDate, type CourtShot, type PitchShot, type PlayerMap, type PlayerMatch, type ShotFilter } from "@/domain/players";
import { fixtureName } from "./form-chart";
import { Panel } from "./panel";
import { Ball, css } from "./parts";
import n from "./profile.module.css";

type Games = Record<string,PlayerMatch>;

/** Cold to hot, always lighter as it gets busier, so it reads without telling colours apart. */
const embers = [[20,16,58,0],[58,22,112,.62],[140,34,118,.82],[222,68,72,.92],[251,146,40,.97],[255,232,140,1]];
function ember(v:number) {
  const at = Math.min(.9999,v)*(embers.length-1), i = Math.floor(at), f = at-i;
  return embers[i].map((c,k)=>c+(embers[i+1][k]-c)*f);
}
/** Cubic weights, so 36 by 24 cells read as one surface. */
const weigh = (t:number) => [(1-t)**3/6,(3*t**3-6*t*t+4)/6,(-3*t**3+3*t*t+3*t+1)/6,t**3/6];

function paint(canvas:HTMLCanvasElement, heat:string) {
  const {wide,deep} = heatGrid, W = canvas.width, H = canvas.height, ctx = canvas.getContext("2d");
  if(!ctx) return;
  const cell = (x:number,y:number) => parseInt(heat[Math.min(deep-1,Math.max(0,y))*wide+Math.min(wide-1,Math.max(0,x))],36)/35;
  const image = ctx.createImageData(W,H);
  for(let py=0;py<H;py++) {
    const gy = (py+.5)/H*deep-.5, y0 = Math.floor(gy), wy = weigh(gy-y0);
    for(let px=0;px<W;px++) {
      const gx = (px+.5)/W*wide-.5, x0 = Math.floor(gx), wx = weigh(gx-x0);
      let v = 0;
      for(let j=0;j<4;j++) for(let i=0;i<4;i++) v += wy[j]*wx[i]*cell(x0+i-1,y0+j-1);
      const [r,g,b,a] = ember(Math.max(0,(v-.05)/.95)), k = (py*W+px)*4;
      image.data[k]=r;image.data[k+1]=g;image.data[k+2]=b;image.data[k+3]=a*255;
    }
  }
  ctx.putImageData(image,0,0);
}
/** The busiest part of the pitch in words, for anyone who cannot see it. */
function busiest(heat:string) {
  const {wide,deep} = heatGrid, at = [...heat].reduce((top,c,i)=>parseInt(c,36)>parseInt(heat[top],36)?i:top,0);
  const x = at%wide/wide, y = Math.floor(at/wide)/deep;
  return `${y<.33?"left":y>.66?"right":"central"} side of the ${x<.33?"defensive":x>.66?"attacking":"middle"} third`;
}
function HeatMap({map}: {map:PlayerMap}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(()=>{ if(canvas.current) paint(canvas.current,map.heat!); },[map.heat]);
  return <figure>
    <figcaption><h3>Heat map</h3><span>{map.touches!.toLocaleString("en-US")} touches · {map.over} {map.over===1?"match":"matches"}</span></figcaption>
    <div className={n.pitch} role="img" aria-label={`Heat map of ${map.touches} touches, busiest on the ${busiest(map.heat!)}`}>
      <canvas ref={canvas} width={420} height={272}/>
      <svg viewBox="0 0 105 68" aria-hidden><path d="M52.5 0v68M0 13.85h16.5v40.3H0M0 24.85h5.5v18.3H0M105 13.85H88.5v40.3H105M105 24.85h-5.5v18.3h5.5M16.5 26.7a9.15 9.15 0 0 1 0 14.6M88.5 26.7a9.15 9.15 0 0 0 0 14.6"/><circle cx="52.5" cy="34" r="9.15"/></svg>
    </div>
    <p className={n.scale} aria-hidden><span>Attack<ChevronRightIcon size={14}/></span><i/><span>Busiest</span></p>
  </figure>;
}

const reach = 44;
const left = (shot:PitchShot) => Math.min(98,Math.max(2,100-shot.y));
const top = (shot:PitchShot) => Math.min(97,Math.max(2.5,(100-shot.x)*1.05/reach*100));
const results:Record<string,string> = {goal:"Goal",saved:"Saved",woodwork:"Woodwork",missed:"Off target",blocked:"Blocked"};

/** The goal as the shooter sees it. Posts and bar sit at 45.2, 54.8 and 38 in the feed. */
function GoalMouth({shot}: {shot:PitchShot}) {
  const across = shot.target&&Math.min(118,Math.max(2,60+(50-shot.target.y)/9.6*88)), up = shot.target&&Math.max(3,44-Math.min(52,shot.target.z)/38*32);
  return <svg className={n.goal} viewBox="0 0 120 48" aria-hidden>
    <path d="M16 44h88M27 12v32M38 12v32M49 12v32M60 12v32M71 12v32M82 12v32M93 12v32M16 20h88M16 28h88M16 36h88" data-net/><path d="M16 44V12h88v32" data-frame/><path d="M2 44h116" data-net/>
    {shot.target&&shot.outcome!=="blocked"&&<circle cx={across} cy={up} r="4.5" data-outcome={shot.outcome}/>}
  </svg>;
}
function Chips<T>({filters, picked, onPick, total}: {filters:ShotFilter<T>[]; picked:string; onPick:(label:string)=>void; total:number}) {
  const names = ["All "+total,...filters.map(f=>`${f.label} ${f.count}`)], at = filters.findIndex(f=>f.label===picked);
  return <FilterChips options={names} selected={names[at+1]} onSelect={v=>onPick(filters[names.indexOf(v)-1]?.label??"")} label="Show shots" accent="var(--tap)" className={n.chips} />;
}
function PitchShots({shots, games, total}: {shots:PitchShot[]; games:Games; total?:number}) {
  const filters = useMemo(()=>pitchFilters(shots),[shots]);
  const [filter,setFilter] = useState("");
  const shown = useMemo(()=>{const f=filters.find(f=>f.label===filter);return f?shots.filter(f.test):shots;},[shots,filters,filter]);
  const [picked,setPicked] = useState<number|null>(null);
  // It opens on the latest goal, or the latest shot of someone without one.
  const chosen = shown.find(x=>x.id===picked) ?? shown.find(x=>x.outcome==="goal") ?? shown[0], at = shown.indexOf(chosen);
  const step = (by:number) => setPicked(shown[(at+by+shown.length)%shown.length].id);
  const pick = (event:MouseEvent<HTMLButtonElement>) => {
    if(!event.detail) return step(1);
    const box = event.currentTarget.getBoundingClientRect(), away = (x:PitchShot) => Math.hypot(left(x)/100*box.width-(event.clientX-box.left),top(x)/100*box.height-(event.clientY-box.top));
    const near = [...shown].sort((a,b)=>away(a)-away(b))[0];
    if(near&&away(near)<36) setPicked(near.id);
  };
  const goals = shots.filter(x=>x.outcome==="goal").length, target = shots.filter(x=>x.outcome==="goal"||x.outcome==="saved").length;
  const inView = shown.filter(x=>x.outcome==="goal").length, scored = `${inView} ${inView===1?"goal":"goals"}`;
  const game = games[chosen.game], measured = shots.every(x=>x.xg!==undefined);
  return <>
    <figure className={n.shots}>
      <figcaption><h3>Shot map</h3><span><b>{shots.length}</b>{total&&total>shots.length?` of ${total}`:""} shots</span><span><b>{goals}</b> {goals===1?"goal":"goals"}</span><span>{measured?<><b>{shots.reduce((sum,x)=>sum+x.xg!,0).toFixed(1)}</b> xG</>:<><b>{Math.round(100*target/shots.length)}%</b> on target</>}</span></figcaption>
      <button type="button" className={n.half} onClick={pick} aria-label={`Shot map: ${scored} from ${shown.length} ${shown.length===1?"shot":"shots"}. Press to step through them.`}>
        <svg viewBox={`0 0 68 ${reach}`} aria-hidden><path d="M13.85 0v16.5h40.3V0M24.85 0v5.5h18.3V0M26.7 16.5a9.15 9.15 0 0 0 14.6 0"/><path d="M30.3 0h7.4" data-goal/>
          {chosen.target&&chosen.outcome!=="blocked"&&<line key={chosen.id} x1={left(chosen)*.68} y1={top(chosen)*reach/100} x2={68-chosen.target.y*.68} y2="0"/>}</svg>
        {[...shown].sort((a,b)=>Number(a.outcome==="goal")-Number(b.outcome==="goal")).map(x=><i key={x.id} data-outcome={x.outcome} data-picked={x===chosen||undefined} style={{left:left(x)+"%",top:top(x)+"%"}}>{x.outcome==="goal"&&<Ball/>}</i>)}
      </button>
      <p className={n.key} aria-hidden><span data-outcome="goal"><Ball/>Goal</span><span data-outcome="saved">On target</span><span data-outcome="missed">Off target</span></p>
    </figure>
    <div className={n.detail} aria-live="polite">
      <header><button type="button" onClick={()=>step(1)} aria-label="Earlier shot"><ChevronLeftIcon size={20}/></button><p><b>{game?fixtureName(game):"Match"}</b><small>{game&&[shortDate(game.date),game.score].filter(Boolean).join(" · ")}</small></p><button type="button" onClick={()=>step(-1)} aria-label="Later shot"><ChevronRightIcon size={20}/></button></header>
      <GoalMouth shot={chosen}/>
      <strong data-outcome={chosen.outcome}>{results[chosen.outcome]}<small>{chosen.minute}</small></strong>
      <dl>{([["Shot",chosen.body],["From",chosen.situation],["xG",chosen.xg?.toFixed(2)],["xG on target",["goal","saved"].includes(chosen.outcome)?chosen.xgot?.toFixed(2):undefined]] as const).map(([k,v])=>v&&<div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
    </div>
    {filters.length>1&&<div className={n.filters}><Chips filters={filters} picked={filter} total={shots.length} onPick={v=>{setFilter(v);setPicked(null);}}/></div>}
  </>;
}
/** Where a footballer spends the season: every touch, then every shot. */
export function PitchMap({map, matches, title, total, order}: {order?:number; map:PlayerMap; matches:PlayerMatch[]; title?:string; /** Shots of the season, where the feed placed fewer of them. */ total?:number}) {
  const games = useMemo(()=>Object.fromEntries(matches.map(m=>[m.id,m])),[matches]);
  const shots = useMemo(()=>pitchShots(map),[map]);
  if(!map.heat&&shots.length<3) return null;
  return <Panel id="map" title="On the pitch" note={title} order={order}><div className={n.maps} data-solo={!map.heat?"shots":shots.length<3?"heat":undefined}>
    {map.heat&&<HeatMap map={map}/>}
    {shots.length>=3&&<PitchShots shots={shots} games={games} total={total}/>}
  </div></Panel>;
}

const court = 36;
/** Every shot of an NBA season on the half court, and how it fell from each part of it. */
export function CourtMap({map, matches, title, order}: {order?:number; map:PlayerMap; matches:PlayerMatch[]; title?:string}) {
  const games = useMemo(()=>Object.fromEntries(matches.map(m=>[m.id,m])),[matches]);
  const shots = useMemo(()=>courtShots(map).filter(x=>x.y+5.25<=court),[map]);
  const filters = useMemo(()=>courtFilters(shots),[shots]);
  const [filter,setFilter] = useState("");
  const [picked,setPicked] = useState<number|null>(null);
  const [zone,setZone] = useState("");
  const base = filters.find(f=>f.label===filter), shown = shots.filter(x=>(!base||base.test(x))&&(!zone||x.zone===zone)), chosen = shown.find(x=>x.id===picked);
  const zones = courtZones.map(name=>{const all=shots.filter(x=>x.zone===name);return {name,all:all.length,made:all.filter(x=>x.made).length};}).filter(z=>z.all);
  const at = (x:CourtShot) => [Math.min(49,Math.max(1,x.x)),x.y+5.25] as const;
  const pick = (event:MouseEvent<HTMLButtonElement>) => {
    if(!event.detail) return setPicked(shown[(shown.findIndex(x=>x.id===picked)+1)%shown.length]?.id??null);
    const box = event.currentTarget.getBoundingClientRect(), away = (x:CourtShot) => Math.hypot(at(x)[0]/50*box.width-(event.clientX-box.left),at(x)[1]/court*box.height-(event.clientY-box.top));
    const near = [...shown].sort((a,b)=>away(a)-away(b))[0];
    setPicked(near&&away(near)<30?near.id:null);
  };
  const game = chosen&&games[chosen.game], made = shots.filter(x=>x.made).length;
  return <Panel id="map" title="On the court" note={title} order={order}><div className={n.maps} data-solo="court">
    <figure className={n.shots}>
      <figcaption><h3>Shot map</h3><span><b>{made}</b> of {shots.length}</span><span><b>{Math.round(100*made/shots.length)}%</b></span></figcaption>
      <button type="button" className={n.half} data-court onClick={pick} aria-label={`Shot map: ${shown.length} shots, ${shown.filter(x=>x.made).length} made. Press to step through them.`}>
        <svg viewBox={`0 0 50 ${court}`} aria-hidden><path d="M17 0V19H33V0M19 19a6 6 0 0 0 12 0M3 0V14.2A23.75 23.75 0 0 0 47 14.2V0M22 4H28"/><circle cx="25" cy="5.25" r=".8"/>
          <g key={filter+zone}>{[...shown].sort((a,b)=>Number(a.made)-Number(b.made)).map(x=><circle key={x.id} cx={at(x)[0]} cy={at(x)[1]} r={x===chosen?.8:.5} data-made={x.made||undefined} data-picked={x===chosen||undefined}/>)}</g></svg>
      </button>
      <p className={n.key} aria-live="polite">{chosen ? <strong>{chosen.made?"Made":"Missed"} {chosen.three?"three":"two"}{game&&<small>{fixtureName(game)} · {shortDate(game.date)}</small>}</strong> : <><span data-outcome="saved">Made</span><span data-outcome="missed">Missed</span></>}</p>
    </figure>
    <div className={n.zones}><h3>By zone</h3><ul>{zones.map(z=><li key={z.name}><button type="button" aria-pressed={zone===z.name} onClick={()=>{setZone(zone===z.name?"":z.name);setPicked(null);}}>
      <span>{z.name}</span><small>{z.made} of {z.all}</small><b>{Math.round(100*z.made/z.all)}%</b><i aria-hidden><u style={css({width:100*z.made/z.all+"%"})}/></i></button></li>)}</ul>
      <Chips filters={filters} picked={filter} total={shots.length} onPick={v=>{setFilter(v);setPicked(null);}}/></div>
  </div></Panel>;
}
