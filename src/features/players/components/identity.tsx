"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useId, type CSSProperties } from "react";
import { ChevronLeftIcon, ChevronRightIcon, CricketIcon, FootballIcon, BasketballIcon, MotorsportIcon, StarIcon, StarOutlineIcon, TennisIcon } from "@statoz/design-system/web";
import type { Sport } from "@/domain/sports";
import { callName, playerPath, thousands, type PlayerSummary } from "@/domain/players";
import { publicAsset } from "@/shared/config/base-path";
import { toggleFollow, usePlayerLists } from "../state/player-list-store";
import s from "./players.module.css";

export const sports = {
  football: ["Football", FootballIcon, "cyan"],
  cricket: ["Cricket", CricketIcon, "violet"],
  basketball: ["Basketball", BasketballIcon, "gold"],
  tennis: ["Tennis", TennisIcon, "lime"],
  motorsport: ["Motorsport", MotorsportIcon, "orange"],
} as const;

export function theme(sport: Sport) {
  return { "--sport": `var(--ds-color-accent-${sports[sport][2]})`,
    "--scene": `url("${publicAsset("/assets/backgrounds/hub/" + sport + "-wide.svg")}")`,
  } as CSSProperties;
}
export function Back({fallback}: {fallback:string}) {
  const router = useRouter();
  return <button type="button" className={s.back} onClick={() => window.history.length > 1 ? router.back() : router.push(fallback)} aria-label="Go back"><ChevronLeftIcon size={22}/></button>;
}

/** Text that stays readable on a club colour. */
function inkOn(hex: string) {
  const [r,g,b] = [0,2,4].map(i => parseInt(hex.slice(i,i+2),16));
  return .299*r + .587*g + .114*b > 150 ? "#0b1020" : "#ffffff";
}
/** A plain shirt in club colours for anyone without a portrait. */
function Shirt({kit, number, name, sleeves}: {kit:(string|undefined)[]; number?:string; name?:string; sleeves:boolean}) {
  const clip = useId();
  const [main="334155", trim="ffffff"] = kit;
  const body = sleeves ? "M22 10 8 17 3 34l10 4 3-6v30h32V32l3 6 10-4-5-17-14-7c-2 5-18 5-20 0Z" : "M20 8v10c0 6-4 9-6 10v34h36V28c-2-1-6-4-6-10V8h-6c0 9-12 9-12 0Z";
  return <svg viewBox="0 0 64 68" className={s.shirt} aria-hidden>
    <clipPath id={clip}><path d={body}/></clipPath>
    <path d={body} fill={"#"+main} stroke="rgb(255 255 255 / .38)" strokeWidth="1.2"/>
    <path d="M0 58h64v4H0z" fill={"#"+trim} clipPath={`url(#${clip})`}/>
    {number && <text x="32" y={name?49:46} textAnchor="middle" fill={inkOn(main)} fontSize="20" fontWeight="900">{number}</text>}
    {name && <text transform={`translate(32 ${number?27:36}) scale(${Math.min(.55,2.7/name.length)})`} textAnchor="middle" fill={inkOn(main)} fontSize="12" fontWeight="800">{name.toUpperCase()}</text>}
  </svg>;
}

export function Portrait({p, large}: {p:Pick<PlayerSummary,"sport"|"name"|"number"|"image"|"thumb"|"kit">; large?:boolean}) {
  const image = large ? p.image : p.thumb ?? p.image;
  return <span className={s.portrait} aria-hidden>{image ?
    <Image width={300} height={300} unoptimized loading={large?"eager":"lazy"} src={publicAsset(image)} alt="" /> :
    p.kit?.[0] ? <Shirt kit={p.kit} number={p.number} name={large?callName(p.sport,p.name).split(" ").at(-1):undefined} sleeves={p.sport!=="basketball"}/> :
    p.name.split(" ").filter((_,i,a) => !i || i === a.length-1).map(v=>v[0]).join("")}</span>;
}

export function PlayerRows({players, league, team, plain}: {players:PlayerSummary[]; league?:string; team?:string; plain?:boolean}) {
  return <ul className={s.rows} data-plain={plain||undefined}>{players.map(p => {
    const t = p.teams.find(t=>(!league || t.league===league)&&(!team || team===t.team)) ?? p.teams[0];
    const Icon = sports[p.sport][1];
    return <li key={playerPath(p.sport,p.id)}><Link className={s.row} prefetch={false} href={playerPath(p.sport,p.id)} style={theme(p.sport)}>
      <Portrait p={p}/>
      <span className={s.identity}><strong>{p.name}</strong><small><Icon aria-label={sports[p.sport][0]} size={15}/>{[t.code || p.country, p.role || sports[p.sport][0]].filter(Boolean).join(" · ")}</small></span>
      {p.metric && p.value !== undefined && t.league === p.teams[0].league && <span className={s.metric}><b>{thousands(p.value)}</b><small>{p.metric}</small></span>}
      <ChevronRightIcon size={15}/>
    </Link></li>;
  })}</ul>;
}

export function FollowButton({id}: {id:string}) {
  const on = usePlayerLists().followed.includes(id);
  const Icon = on ? StarIcon : StarOutlineIcon;
  return <button type="button" className={s.share} aria-pressed={on} data-on={on||undefined} onClick={()=>toggleFollow(id)}><Icon size={18}/><span>{on?"Following":"Follow"}</span></button>;
}

/** The shape of what is on its way, so the page does not jump when it lands. */
export function Skeleton({kind}: {kind:"boards"|"list"|"duel"}) {
  return <div className={s.skeleton} data-kind={kind} role="status"><span className="sr-only">Loading players</span>{Array.from({length:kind==="list"?8:kind==="duel"?4:7},(_,i)=><i key={i} aria-hidden/>)}</div>;
}
export function LoadFailed({onRetry}: {onRetry:()=>void}) {
  return <div className={s.empty} role="alert"><p>The numbers didn’t load.</p><button type="button" onClick={onRetry}>Try again</button></div>;
}
/** Cricsheet's licence asks for the credit wherever its figures appear. */
export function Sources({cricket}: {cricket?:boolean}) {
  return <p className={s.source}>ESPN{cricket&&<> · <a href="https://cricsheet.org" target="_blank" rel="noreferrer">Cricsheet</a> · Wikipedia</>} · 28 Dec 2026</p>;
}
