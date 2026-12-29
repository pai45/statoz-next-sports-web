"use client";

import Link from "next/link";
import { useEffect, useState, useSyncExternalStore, type CSSProperties } from "react";
import { ChevronRightIcon, FilterChips, ShareIcon, SwapHorizIcon, UnderlineTabs } from "@statoz/design-system/web";
import type { SportTeam } from "@/domain/matches";
import { boardLeagues, competitionNames, formSeries, headlineStats, metric, ordinal, roleGroup, shortDate, statGroups, type IccRank, type Player, type PlayerCareer, type PlayerStandings, type PlayerSummary, type PlayerView } from "@/domain/players";
import { TeamBadge } from "@/features/matches/components/team-badge";
import { useNameBreadcrumb } from "@/features/shell/state/breadcrumb-label";
import { rememberPlayer } from "../state/player-list-store";
import { Career, IccBrief } from "./career";
import { FormChart } from "./form-chart";
import { Back, FollowButton, PlayerRows, Portrait, Sources, sports, theme } from "./identity";
import { MatchLog, type Crests } from "./match-log";
import { Panel } from "./panel";
import { Radar } from "./radar";
import { SeasonTiles, StatList } from "./season";
import s from "./players.module.css";

export type ProfileTeam = { name:string; league:string; teamUrl?:string; leagueUrl:string; crest?:SportTeam };
export type NextMatch = { id:string; home:SportTeam; away:SportTeam; league:string; live:boolean };

const moved = "statoz:player-address";
function subscribeAddress(listener:()=>void) {
  for(const event of ["hashchange","popstate",moved]) window.addEventListener(event,listener);
  return () => { for(const event of ["hashchange","popstate",moved]) window.removeEventListener(event,listener); };
}
function move(url:string) {
  window.history.replaceState(null,"",url);
  window.dispatchEvent(new Event(moved));
}
/** Keeps the open section in the address, so a shared link opens on it. */
function useHashTab(tabs:string[]) {
  const hash = useSyncExternalStore(subscribeAddress,()=>window.location.hash.slice(1),()=>"");
  const tab = tabs.find(t=>t.toLowerCase()===hash) ?? tabs[0];
  return [tab,(next:string)=>move(window.location.pathname+window.location.search+(next===tabs[0]?"":"#"+next.toLowerCase()))] as const;
}
/** The format a cricketer's page shows, also from the address. Read without useSearchParams, which would leave the built page empty until scripts run. */
function useFormat() {
  const search = useSyncExternalStore(subscribeAddress,()=>window.location.search,()=>"");
  return [new URLSearchParams(search).get("format"),(key:string)=>move(window.location.pathname+"?format="+key+window.location.hash)] as const;
}

export function PlayerProfile({player:p, teams, age, next, standings, career, similar, crests, views=[], opening, icc=[]}: {
  player:Player; teams:ProfileTeam[]; age?:number; next?:NextMatch; standings?:PlayerStandings; career?:PlayerCareer; similar:PlayerSummary[]; crests:Crests; views?:PlayerView[]; opening?:string; icc?:IccRank[];
}) {
  const [share,setShare] = useState("");
  const [span,setSpan] = useState("");
  const [format,setFormat] = useFormat();
  const key = p.sport+"/"+p.id;
  // A cricketer has a season in every format; everyone else has one.
  const view = views.find(v=>v.key===format) ?? views.find(v=>v.key===opening) ?? views[0];
  const now = view ?? {label:"",season:p.season,stats:p.stats,career:undefined,ranks:p.ranks??[],standings,matches:p.matches};
  const played = Object.keys(now.stats).length>0;
  const year = view&&(view.season?.slice(view.label.length+1)||"Season");
  const spans = view&&played&&view.career ? [year!,"Career"] : [];
  const whole = Boolean(view?.career)&&(!played||span==="Career");
  const stats = whole ? view!.career! : now.stats;
  const title = whole ? view!.label+" career" : now.season;
  const headline = headlineStats(p.sport,p.role,stats);
  const total = statGroups(p.sport,stats).reduce((n,g)=>n+g.stats.length,0);
  const series = formSeries(p.sport,p.role,now.matches);
  const {Born:born, ...bio} = p.bio;
  const facts = ([["Position",p.sport==="tennis"||p.sport==="motorsport"?undefined:p.role],["Number",p.number&&"#"+p.number],["Age",age&&String(age),born&&shortDate(born,true)],["Country",p.country],
    ...Object.entries(bio).map(([k,v])=>[k,metric(k,v)])] as [string,string|undefined,string?][]).filter(([,v])=>v);
  const details = facts.slice(6).map(([k,v])=>[k,v!] as [string,string]);
  const games = p.sport==="motorsport"?"Races":"Matches";
  const tabs = ["Overview", ...(total>headline.length?["Stats"]:[]), ...(now.matches.length>5?[games]:[]), ...(career?["Career"]:[])];
  const [tab,setTab] = useHashTab(tabs);
  const Icon = sports[p.sport][1];
  const club = p.kit?.[0];
  const bowler = roleGroup(p.sport,p.role)==="Bowler";
  // The places worth a badge: the ICC's list for cricket, the league's top three elsewhere.
  const badges = icc.length ? icc.slice(0,3).map(r=>({place:r.place,text:`ICC ${r.format} ${r.kind}`})) : views.length ? [] : (p.ranks??[]).filter(r=>r.place<=3).slice(0,3).map(r=>({place:r.place,text:r.metric}));
  useNameBreadcrumb(p.name);
  useEffect(()=>rememberPlayer(key),[key]);

  async function shareProfile() {
    try {
      if(navigator.share) await navigator.share({title:p.name,url:window.location.href});
      else {
        await navigator.clipboard.writeText(window.location.href);
        setShare("Link copied");
      }
    } catch(error) {
      if((error as Error).name!=="AbortError")setShare(window.location.href);
    }
  }
  const [first,...rest] = p.name.split(" ");
  const spanChips = spans.length>1&&<FilterChips options={spans} selected={whole?"Career":spans[0]} onSelect={setSpan} label="Figures from" accent="var(--sport)" className={s.miniChips}/>;
  const covered = boardLeagues[p.sport]?.includes(p.teams[0].league);

  return <div className={s.page} style={theme(p.sport)}>
    <section className={s.hero} style={club?{"--club":"#"+club} as CSSProperties:undefined}><div>
      <div className={s.heroBar}><Back fallback="/players"/>
        <FollowButton id={key}/>
        {(p.season||views.length>0)&&<Link className={s.share} href={"/players/compare?a="+key} aria-label="Compare" title="Compare"><SwapHorizIcon size={20}/></Link>}
        <button type="button" className={s.share} onClick={shareProfile} aria-label="Share" title="Share"><ShareIcon size={18}/></button>
      </div>
      {p.number&&p.image&&<span className={s.ghost} aria-hidden>{p.number}</span>}
      <Portrait p={p} large/>
      <div className={s.heroText}>
        <h1>{rest.length?<>{first} <b>{rest.join(" ")}</b></>:<b>{first}</b>}</h1>
        <div className={s.links}>{teams.map(t=><span key={t.league+t.name}>
          {t.crest&&p.sport!=="motorsport"?<TeamBadge team={t.crest} size={30}/>:<Icon size={20} aria-label={sports[p.sport][0]}/>}
          {t.name&&(t.teamUrl?<Link href={t.teamUrl}>{t.name}</Link>:<b>{t.name}</b>)}
          <Link href={t.leagueUrl} data-league>{competitionNames[t.league]}</Link>
        </span>)}</div>
        {!!badges.length&&<ul className={s.badges} aria-label={icc.length?"ICC rankings":"League ranks"}>{badges.map(b=><li key={b.text} data-top={b.place<=3||undefined}><b>{ordinal(b.place)}</b>{b.text}</li>)}</ul>}
      </div>
      <dl className={s.facts}>{facts.slice(0,6).map(([k,v,extra])=><div key={k}><dt>{k}</dt><dd>{v}{extra&&<small>{extra}</small>}</dd></div>)}</dl>
    </div></section>
    {share&&<p className={s.source} role="status">{share}</p>}
    {tabs.length>1&&<UnderlineTabs tabs={tabs.map(t=>({id:t,label:t.toUpperCase()}))} activeIndex={tabs.indexOf(tab)} onChange={i=>setTab(tabs[i])} label="Player sections" accent="var(--sport)" className={s.tabs}/>}
    {views.length>1&&tab!=="Career"&&<FilterChips label="Format" className={s.chips} options={views.map(v=>v.label)} selected={view!.label} accent="var(--sport)" onSelect={label=>{setSpan("");setFormat(views.find(v=>v.label===label)!.key);}}/>}
    <div role="tabpanel" aria-label={tab} className={s.body}>
      {tab==="Overview"&&<div className={s.columns} key={view?.key}>
        <div>
          {!!headline.length&&<SeasonTiles key={title} title={title} stats={headline} ranks={whole?[]:now.ranks} standings={whole?undefined:now.standings} order={1} aside={spanChips} action={tabs.includes("Stats")?"All stats":undefined} onAction={()=>setTab("Stats")}/>}
          {!!series.length&&<FormChart sport={p.sport} series={series} order={3}/>}
          {!!now.matches.length&&<Panel title={p.sport==="motorsport"?"Latest races":"Latest matches"} order={5} action={now.matches.length>5?`All ${now.matches.length}`:undefined} onAction={()=>setTab(games)}>
            <MatchLog player={p} matches={now.matches.slice(0,5)} crests={crests} brief/></Panel>}
          {!headline.length&&!now.matches.length&&<p className={s.empty}>No season stats for {p.name} yet.</p>}
        </div>
        <div>
          {next&&<Panel title={next.live?"Live now":"Next match"} note={next.league} order={2}>
            <Link className={s.next} href={`/matches/${next.id}#predict`}><span><TeamBadge team={next.home} size={40}/>{next.home.name}</span><i>vs</i><span><TeamBadge team={next.away} size={40}/>{next.away.name}</span><b>Predict<ChevronRightIcon size={16}/></b></Link></Panel>}
          {!!now.standings?.shape.length&&<Radar standings={now.standings} order={4}/>}
          {!!career?.icc?.length&&<Panel title="ICC tournaments" order={6} action={career.icc.length>4?`All ${career.icc.length}`:undefined} onAction={()=>setTab("Career")}><IccBrief icc={career.icc} bowler={bowler}/></Panel>}
          {!!similar.length&&<Panel title="Similar players" order={7}><PlayerRows players={similar} plain/></Panel>}
        </div>
      </div>}
      {tab==="Stats"&&<StatList key={view?.key} sport={p.sport} stats={stats} title={title} standings={whole?undefined:now.standings} aside={spanChips} unranked={whole||p.sport==="tennis"?undefined:view||covered?"Ranks appear after more playing time.":"No league ranks for this competition."}/>}
      {tab===games&&<Panel title={view?view.label:p.season??"Matches"} note={`${now.matches.length} ${p.sport==="motorsport"?"races":"matches"}`}><MatchLog player={p} matches={now.matches} crests={crests}/></Panel>}
      {tab==="Career"&&<Career career={career} details={details} nba={p.sport==="basketball"} bowler={bowler}/>}
    </div>
    <Sources cricket={views.length>0}/>
  </div>;
}
