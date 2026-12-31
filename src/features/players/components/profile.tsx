"use client";

import Link from "next/link";
import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { ChevronRightIcon, FilterChips, ShareIcon, SwapHorizIcon } from "@statoz/design-system/web";
import type { SportTeam } from "@/domain/matches";
import { aboutPlayer, arcStats, boardLeagues, careerArc, competitionNames, formSeries, gameNotes, headlineStats, metric, ordinal, pitchShots, roleGroup, shortDate, strongFoot, type IccRank, type Player, type PlayerCareer, type PlayerMap, type PlayerRecord, type PlayerStandings, type PlayerSummary, type PlayerView } from "@/domain/players";
import { TeamBadge } from "@/features/matches/components/team-badge";
import { rememberPlayer } from "../state/player-list-store";
import { CricketCareer } from "./career";
import { CareerArc } from "./career-arc";
import { CareerCard } from "./career-card";
import { Facts, type Fact } from "./facts";
import { FormChart } from "./form-chart";
import { Back, CricketCredit, FollowButton, PlayerRows, Portrait, sports, theme } from "./identity";
import { MatchLog, type Crests } from "./match-log";
import { Panel } from "./panel";
import { clubTone, css, Switch } from "./parts";
import { Radar } from "./radar";
import { Performance, SeasonCard } from "./season";
import { CourtMap, PitchMap } from "./season-map";
import { Trophies } from "./trophies";
import s from "./players.module.css";
import n from "./profile.module.css";

export type ProfileTeam = { name:string; league:string; teamUrl?:string; leagueUrl:string; crest?:SportTeam };
export type NextMatch = { id:string; home:SportTeam; away:SportTeam; league:string; live:boolean };

const moved = "statoz:player-address";
function subscribeAddress(listener:()=>void) {
  for(const event of ["popstate",moved]) window.addEventListener(event,listener);
  return () => { for(const event of ["popstate",moved]) window.removeEventListener(event,listener); };
}
/** The format a cricketer's page shows, kept in the address. Read without useSearchParams, which would leave the built page empty until scripts run. */
function useFormat() {
  const search = useSyncExternalStore(subscribeAddress,()=>window.location.search,()=>"");
  return [new URLSearchParams(search).get("format"),(key:string)=>{
    window.history.replaceState(null,"",window.location.pathname+"?format="+key+window.location.hash);
    window.dispatchEvent(new Event(moved));
  }] as const;
}
/** What a bio calls a thing, where the page has a shorter or clearer word. */
const factNames:Record<string,string> = {Debut:"NBA debut",Batting:"Bats",Bowling:"Bowls",Birthplace:"Born in"};

export function PlayerProfile({player:p, teams, age, next, standings, career, record, map, similar, crests, views=[], opening, icc=[]}: {
  player:Player; teams:ProfileTeam[]; age?:number; next?:NextMatch; standings?:PlayerStandings; career?:PlayerCareer; record?:PlayerRecord; map?:PlayerMap; similar:PlayerSummary[]; crests:Crests; views?:PlayerView[]; opening?:string; icc?:IccRank[];
}) {
  const [share,setShare] = useState("");
  const [span,setSpan] = useState("");
  const [format,setFormat] = useFormat();
  const key = p.sport+"/"+p.id, football = p.sport==="football", nba = p.sport==="basketball";
  // A cricketer has a season in every format; everyone else has one.
  const view = views.find(v=>v.key===format) ?? views.find(v=>v.key===opening) ?? views[0];
  const now = view ?? {label:"",season:p.season,stats:p.stats,career:undefined,ranks:p.ranks??[],standings,matches:p.matches};
  const played = Object.keys(now.stats).length>0;
  const year = view&&(view.season?.slice(view.label.length+1)||"Season");
  const spans = view&&played&&view.career ? [year!,"Career"] : [];
  const whole = Boolean(view?.career)&&(!played||span==="Career");
  const stats = whole ? view!.career! : now.stats;
  const title = whole ? view!.label+" career" : now.season;
  const seasoned = headlineStats(p.sport,p.role,stats).length>0;
  const league = competitionNames[p.teams[0].league];
  const keeper = football&&roleGroup(p.sport,p.role)==="Goalkeeper", bowler = roleGroup(p.sport,p.role)==="Bowler";
  const arc = careerArc(record?.seasons??[],arcStats(p.sport,roleGroup(p.sport,p.role)));
  const series = arc.length ? [] : formSeries(p.sport,p.role,now.matches);
  const notes = useMemo(()=>football?gameNotes(map):{},[football,map]);
  const covered = boardLeagues[p.sport]?.includes(p.teams[0].league);

  const {Born:born, ...bio} = p.bio;
  const caps = record?.national[0], home = record?.clubs.find(c=>c.years.endsWith("–"));
  const facts = ([["Age",age&&String(age),born&&shortDate(born,true)],["Country",p.country],[p.sport==="motorsport"?"Number":"Shirt",p.number],
    ...Object.entries(bio).map(([k,v])=>[factNames[k]??k,metric(k,v)]),
    ["Shoots with",football&&map?strongFoot(pitchShots(map)):undefined],
    ["Position",p.sport==="tennis"||p.sport==="motorsport"||map?.spots?.length?undefined:p.role],
    ["Caps",caps?.apps?String(caps.apps):undefined,caps?.goals&&!keeper?`${caps.goals} ${caps.goals===1?"goal":"goals"}`:undefined],
    ["Joined",home?.years.slice(0,4),home?.loan?"On loan":undefined],
  ] as [string,string|undefined,string?][]).flatMap(([label,value,extra]):Fact[]=>value?[{label,value,extra}]:[]);
  const tone = clubTone(...(p.kit?.map(c=>c&&"#"+c) as [string?,string?]|undefined)??[]) ?? clubTone(teams[0]?.crest?.color,teams[0]?.crest?.secondaryColor);
  // The places worth a badge: the ICC's list for cricket, the league's top three elsewhere.
  const badges = icc.length ? icc.slice(0,3).map(r=>({place:r.place,text:`ICC ${r.format} ${r.kind}`})) : views.length ? [] : (p.ranks??[]).filter(r=>r.place<=3).slice(0,3).map(r=>({place:r.place,text:r.metric}));
  const about = aboutPlayer(p,{age,record,career,season:title,stats});
  const Icon = sports[p.sport][1];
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
  // With no match ahead, the side column has room for more.
  const beside = !next;
  const alike = similar.length>0&&<Panel title="Similar players" className={beside?undefined:n.similar} order={11}><PlayerRows players={similar} plain/></Panel>;
  const [first,...rest] = p.name.split(" ");

  return <div className={`${s.page} ${n.night}`} style={{...theme(p.sport),...(tone?css({"--club":tone,"--sport":tone}):{})}} data-player-page>
    <header className={n.hero}>
      <div className={n.bar}><Back fallback="/players"/>
        <FollowButton id={key}/>
        {(p.season||views.length>0)&&<Link className={s.share} href={"/players/compare?a="+key} aria-label="Compare" title="Compare"><SwapHorizIcon size={20}/></Link>}
        <button type="button" className={s.share} onClick={shareProfile} aria-label="Share" title="Share"><ShareIcon size={18}/></button>
      </div>
      {p.number&&p.image&&<span className={n.ghost} aria-hidden>{p.number}</span>}
      <div className={n.figure} data-shirt={!p.image||undefined}><Portrait p={p} large/></div>
      <div className={n.who}>
        <h1>{rest.length?<>{first} <b>{rest.join(" ")}</b></>:<b>{first}</b>}</h1>
        <div className={n.links}>{teams.map(t=><span key={t.league+t.name}>
          {t.crest&&p.sport!=="motorsport"?<TeamBadge team={t.crest} size={34}/>:<Icon size={20} aria-label={sports[p.sport][0]}/>}
          {t.name&&(t.teamUrl?<Link href={t.teamUrl}>{t.name}</Link>:<b>{t.name}</b>)}
          <Link href={t.leagueUrl} data-league>{competitionNames[t.league]}</Link>
        </span>)}</div>
        {!!badges.length&&<ul className={n.badges} aria-label={icc.length?"ICC rankings":"League ranks"}>{badges.map(b=><li key={b.text} data-top={b.place<=3||undefined}><b>{ordinal(b.place)}</b>{b.text}</li>)}</ul>}
      </div>
      {share&&<p className={n.shared} role="status">{share}</p>}
    </header>
    <div className={n.body}>
      {views.length>1&&<FilterChips label="Format" className={n.formats} options={views.map(v=>v.label)} selected={view!.label} accent="var(--tap)" onSelect={label=>{setSpan("");setFormat(views.find(v=>v.label===label)!.key);}}/>}
      {/* The numbers are the order on a phone, where the columns become one. */}
      <div className={`${s.columns} ${n.columns}`}>
        <div key={"season"+view?.key}>
          <Facts facts={facts} map={map} order={1}/>
          {seasoned&&<SeasonCard key={title} sport={p.sport} role={p.role} title={title} stats={stats} whole={whole} ranks={now.ranks} order={2} competitions={football?career?.competitions?.filter(c=>c.name!==league):undefined}
            aside={spans.length>1&&<Switch options={spans} value={whole?"Career":spans[0]} onChange={setSpan} label="Figures from"/>}/>}
          {arc.length>0&&<CareerArc lines={arc} rates={nba} order={4}/>}
          {series.length>0&&<FormChart sport={p.sport} series={series} order={4} className={n.grow}/>}
          {!seasoned&&!now.matches.length&&<p className={s.empty} style={{order:2}}>No season stats for {p.name} yet.</p>}
        </div>
        <div key={"beside"+view?.key}>
          {!!now.standings?.shape.length&&<Radar standings={now.standings} order={6}/>}
          {next&&<Panel title={next.live?"Live now":"Next match"} note={next.league} order={3}>
            <Link className={`${s.next} ${n.next}`} href={`/matches/${next.id}#predict`}><span><TeamBadge team={next.home} size={44}/>{next.home.name}</span><i>vs</i><span><TeamBadge team={next.away} size={44}/>{next.away.name}</span><b>Predict<ChevronRightIcon size={16}/></b></Link></Panel>}
          {record&&<CareerCard record={record} keeper={keeper} nba={nba} order={7}/>}
          {beside&&alike}
        </div>
        <div className={n.wide}>
          {now.matches.length>0&&<MatchLog key={view?.key} player={p} matches={now.matches} crests={crests} notes={notes} title={p.sport==="motorsport"?"Races":"Matches"} order={5}/>}
          {map&&football&&<PitchMap order={8} map={map} matches={p.matches} title={p.season} total={Number(p.stats.Shots)}/>}
          {map&&nba&&<CourtMap order={8} map={map} matches={p.matches} title={p.season}/>}
          {seasoned&&<Performance order={9} key={"stats"+view?.key} sport={p.sport} stats={stats} title={title} standings={whole?undefined:now.standings} unranked={whole||p.sport==="tennis"?undefined:view||covered?"Ranks appear after more playing time.":"No league ranks for this competition."}/>}
          {!!record?.trophies.length&&<Trophies shelves={record.trophies} awards={nba} order={10}/>}
          {!record&&career&&<CricketCareer career={career} bowler={bowler} order={10}/>}
          {!beside&&alike}
          <Panel title="About" order={12}><p className={n.about}>{about.join(" ")}</p></Panel>
        </div>
      </div>
      {views.length>0&&<CricketCredit/>}
    </div>
  </div>;
}
