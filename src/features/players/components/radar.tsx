import type { PlayerStandings, Shape } from "@/domain/players";
import { Panel } from "./panel";
import s from "./players.module.css";

const size = 78;
const point = (i:number, n:number, reach:number) => {
  const angle = 2*Math.PI*i/n-Math.PI/2;
  return [Math.cos(angle)*size*reach, Math.sin(angle)*size*reach] as const;
};
const ring = (n:number, reach:(i:number)=>number) => Array.from({length:n},(_,i)=>point(i,n,reach(i)).map(v=>v.toFixed(1)).join(",")).join(" ");
const shortName = (stat:string) => stat.replace(" / game","").replace("Passes completed","Passes").replace("Progressive carries","Carries").replace("Touches in box","Box touches").replace("True shooting %","Shooting").replace("50+ scores","50+").replace(/^(Batting|Bowling) average$/,"Average").replace("Average finish","Finishing").replace("Average qualifying","Qualifying").replace("Points finishes","In points").replace("Big chances created","Big chances");
const reach = (share:number) => Math.max(.04,share/100);
const sides = ["a","b"] as const;

/** One player's shape, or two drawn over each other in the colours of a comparison. */
function Web({stats, shares, label}: {stats:string[]; shares:number[][]; label:string}) {
  const n = stats.length, duel = shares.length>1;
  return <svg viewBox="-160 -116 320 234" className={s.radar} role="img" aria-label={label}>
    {[1,.75,.5,.25].map(r=><polygon key={r} points={ring(n,()=>r)} className={s.web}/>)}
    {stats.map((stat,i)=>{const [x,y]=point(i,n,1);return <line key={stat} x2={x} y2={y} className={s.web}/>;})}
    {shares.map((own,side)=><g key={side} data-side={duel?sides[side]:undefined}>
      <polygon points={ring(n,i=>reach(own[i]))} className={s.shape}/>
      {own.map((share,i)=>{const [cx,cy]=point(i,n,reach(share));return <circle key={i} cx={cx} cy={cy} r="3.5" className={s.vertex}/>;})}
    </g>)}
    {stats.map((stat,i)=>{
      const [x,y] = point(i,n,1.13);
      const anchor = Math.abs(x)<5?"middle":x>0?"start":"end";
      const lift = Math.abs(x)<5?(y<0?-13:7):-4;
      const [left,right] = shares.map(own=>own[i]);
      return <g key={stat}>
        <text x={x} y={y+lift} textAnchor={anchor} className={s.axisValue}>{duel
          ?<><tspan data-behind={left<right||undefined}>{left}</tspan><tspan data-behind> · </tspan><tspan data-behind={right<left||undefined}>{right}</tspan></>:left}</text>
        <text x={x} y={y+lift+12} textAnchor={anchor} className={s.axisName}>{shortName(stat)}</text></g>;
    })}
  </svg>;
}

/** Six figures as a share of peers beaten: the shape says what kind of player this is. */
export function Radar({standings, order}: {standings:PlayerStandings; order?:number}) {
  const {shape,peers,rate} = standings;
  return <Panel title="Strengths" note={"vs "+peers} order={order}>
    <Web stats={shape.map(a=>a.stat)} shares={[shape.map(a=>a.share)]} label={`Percentile among ${peers}: `+shape.map(a=>`${a.stat} ${a.share}`).join(", ")}/>
    <p className={s.caption}>100 is the best in the group{rate?", per 90 minutes":""}</p>
  </Panel>;
}

/** `season` names the year the shape comes from when the figures beside it cover a career. */
export function DuelRadar({stats, shapes, apart, season, names, per90}: {stats:string[]; shapes:[Shape,Shape]; apart:"position"|"league"; season?:string; names:[string,string]; per90:boolean}) {
  const [a,b] = shapes;
  return <Panel title="Strengths" note={(a.peers===b.peers?"vs "+a.peers:"Each vs their own "+apart)+(season?" · "+season:"")}>
    <Web stats={stats} shares={[a.shares,b.shares]} label={`Percentile among peers, ${names[0]} then ${names[1]}: `+stats.map((stat,i)=>`${stat} ${a.shares[i]} and ${b.shares[i]}`).join(", ")}/>
    <p className={s.caption}>100 is the best in the group{per90?", per 90 minutes":""}</p>
  </Panel>;
}
