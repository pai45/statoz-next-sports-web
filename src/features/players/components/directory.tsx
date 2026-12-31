"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useMemo, useRef, type CSSProperties, type ReactNode } from "react";
import { ChevronRightIcon, FilterChips, PersonSearchIcon, SearchField, SwapHorizIcon, UnderlineTabs } from "@statoz/design-system/web";
import { boardLeagues, boardRole, boardsFor, callName, careerScopes, competitionNames, cricketGroups, findPlayers, leaders, lowerIsBetter, playerPath, roleGroup, scoreKeys, scoreOf, shortDate, sortByStat, sportOfLeague, tableColumns, thousands, tooThin, withScores, type Board, type PlayerSummary, type RankingsFile, type StatFile } from "@/domain/players";
import { sportOrder, type Sport } from "@/domain/sports";
import { loadPlayerData, usePeople, usePlayerData } from "../state/player-data";
import { usePlayerLists } from "../state/player-list-store";
import { Back, CricketCredit, LoadFailed, PlayerRows, Portrait, Skeleton, sports, theme } from "./identity";
import s from "./players.module.css";

const pageSize = 30;
const sportLabels = ["All sports", ...sportOrder.map(key=>sports[key][0])];
type Lead = { p:PlayerSummary; place:number; value:string; reach:number };
type Filled = { board:Board; top:PlayerSummary[]; season?:string };

export function PlayerSearchResults({found, query}: {found:PlayerSummary[]; query:string}) {
  return <section className={s.searchResults}>
    <Link href={found.length ? "/players?q="+encodeURIComponent(query) : "/players"} className={s.action}>
      <PersonSearchIcon size={20}/>{found.length ? `Players · ${found.length} ${found.length === 1 ? 'result' : 'results'}` : "Browse all players"}<ChevronRightIcon size={18}/>
    </Link>
    {found.length > 0 && <PlayerRows players={found.slice(0,6)} />}
  </section>;
}

/** Followed players first, then the ones opened lately. */
function YourPlayers() {
  const {followed,recent} = usePlayerLists();
  const people = usePeople(followed.length+recent.length>0);
  const byKey = useMemo(()=>new Map(people?.map(p=>[p.sport+"/"+p.id,p])),[people]);
  const shown = [...followed,...recent.filter(k=>!followed.includes(k))].flatMap(k=>byKey.get(k)??[]).slice(0,16);
  if(!shown.length) return null;
  return <section aria-label="Your players" className={s.yours}>
    <h2 className={s.title}>{!followed.length?"Recently viewed":shown.length>followed.length?"Your players":"Following"}</h2>
    <ul>{shown.map(p=><li key={p.sport+p.id}><Link prefetch={false} href={playerPath(p.sport,p.id)} style={theme(p.sport)} data-followed={followed.includes(p.sport+"/"+p.id)||undefined}>
      <Portrait p={p}/><span>{callName(p.sport,p.name)}</span></Link></li>)}</ul>
  </section>;
}

/** How far each figure reaches against the best one, whichever way the stat counts. */
function reachOf(stat:string, best:string|undefined, value:string|undefined) {
  const [top,own] = [parseFloat(best??""),parseFloat(value??"")];
  if(!(top>0)||!(own>0)) return 0;
  return Math.min(100,Math.round(100*(lowerIsBetter.has(stat)?top/own:own/top)));
}
function placed(players:PlayerSummary[], stat:string):Lead[] {
  let place = 0;
  return players.map((p,i)=>{
    const value = scoreOf(p,stat);
    if(!i||value!==scoreOf(players[i-1],stat)) place = i+1;
    return {p,place,value:value??"–",reach:reachOf(stat,scoreOf(players[0],stat),value)};
  });
}
/** A person's row or card, linked when they have a page of their own. */
function To({p, children, className}: {p:PlayerSummary; children:ReactNode; className?:string}) {
  return p.unlisted ? <div className={className}>{children}</div> : <Link prefetch={false} href={playerPath(p.sport,p.id)} className={className}>{children}</Link>;
}

/** The best of each list as a wall of portraits. The one under the pointer opens up. */
function Stage({leads}: {leads:{p:PlayerSummary; stat:string; value:string; from:string}[]}) {
  const seen = new Set<string>();
  const shown = leads.filter(({p})=>!seen.has(p.sport+p.id)&&seen.add(p.sport+p.id)).slice(0,6);
  if(shown.length<2) return null;
  const open = Math.max(0,shown.findIndex(({p})=>p.image));
  return <ul className={s.stage} aria-label="Leaders">{shown.map(({p,stat,value,from},i)=><li key={p.sport+p.id} data-open={i===open||undefined} style={{...theme(p.sport),"--i":i,...(p.kit?.[0]?{"--club":"#"+p.kit[0]}:{})} as CSSProperties}>
    <To p={p}><Portrait p={p} large/><span><small>{stat}</small><b>{thousands(value)}</b><strong>{p.name}</strong><em>{from}</em></span></To></li>)}</ul>;
}

function BoardPanel({title, note, sport, rows, order, onAll}: {title:string; note:string; sport:Sport; rows:Lead[]; order:number; onAll?:()=>void}) {
  return <section className={s.panel} style={{...theme(sport),"--i":order} as CSSProperties}><div className={s.board}>
    <header className={s.panelHead}><h2>{title}<small>{note}</small></h2>{onAll&&<button type="button" onClick={onAll} aria-label={`All players by ${title}, ${note}`}>All<ChevronRightIcon size={16}/></button>}</header>
    <ol>{rows.map(({p,place,value,reach})=><li key={p.id} style={{"--reach":reach+"%"} as CSSProperties}>
      <To p={p}><i data-top={place<=3||undefined}>{place}</i><Portrait p={p}/><span><strong>{p.name}</strong><small>{p.teams[0].team||p.country}</small></span><b>{thousands(value)}</b></To></li>)}</ol>
  </div></section>;
}

/** The ICC's top ten batters, bowlers and all-rounders of one format. */
function Rankings({people, file, format}: {people:PlayerSummary[]; file:RankingsFile; format:string}) {
  const byId = useMemo(()=>new Map(people.filter(p=>p.sport==="cricket").map(p=>[p.id,p])),[people]);
  const boards = file.boards.filter(b=>b.format===format).map(({kind,rows})=>({kind,rows:rows.map(([id,rating]):Lead=>{
    const p = byId.get(id) ?? {sport:"cricket",id,name:id,teams:[{league:"intl",team:"",code:""}],unlisted:true};
    return {p:{...p,teams:[p.teams.find(t=>t.league==="intl")??{league:"intl",team:p.country??"",code:""}]},place:rows.findIndex(r=>r[1]===rating)+1,value:String(rating),reach:Math.round(100*rating/rows[0][1])};
  })}));
  return <>
    <Stage leads={boards.map(({kind,rows})=>({p:rows[0].p,stat:`No. 1 ${{Batting:"batter",Bowling:"bowler"}[kind]??"all-rounder"}`,value:rows[0].value,from:rows[0].p.teams[0].team}))}/>
    <div className={s.boards}>{boards.map(({kind,rows},i)=><BoardPanel key={format+kind} title={kind} note={`${competitionNames[format]} · ${shortDate(file.date,true)}`} sport="cricket" rows={rows} order={i}/>)}</div>
  </>;
}

/** One competition's players with the season numbers their position is judged on. */
function PlayerTable({players, columns, sort, league, team, onSort}: {players:PlayerSummary[]; columns:string[]; sort:string; league:string; team:string; onSort:(stat:string)=>void}) {
  const ranks = sort?placed(players,sort):[];
  return <div className={s.panel}><div className={s.scroll}><table className={s.table}>
    <thead><tr>{sort&&<th scope="col" className={s.place}>#</th>}<th scope="col">Player</th>
      {columns.map((c,i)=><th key={c} scope="col" aria-sort={c===sort?(lowerIsBetter.has(c)?"ascending":"descending"):undefined} data-extra={(sort?c!==sort:i>1)||undefined}>
        <button type="button" onClick={()=>onSort(c===sort?"":c)}>{c.replace(" / game","").replace("Batting average","Bat avg").replace("Bowling average","Bowl avg")}</button></th>)}</tr></thead>
    <tbody>{players.map((p,row)=>{
      const t = p.teams.find(t=>(!league||t.league===league)&&(!team||team===t.team)) ?? p.teams[0];
      const own = t.league===p.teams[0].league;
      const ranked = sort&&scoreOf(p,sort)!==undefined&&!tooThin(p,sort);
      return <tr key={p.id} data-still={p.unlisted||undefined}>{sort&&<td className={s.place} data-top={ranked&&ranks[row].place<=3||undefined}>{ranked?ranks[row].place:"–"}</td>}
        <th scope="row"><To p={p}><Portrait p={p}/><span><strong>{p.name}</strong><small>{[t.team||p.country,roleGroup(p.sport,p.role)].filter(Boolean).join(" · ")}</small></span></To></th>
        {columns.map((c,j)=><td key={c} data-on={c===sort||undefined} data-extra={(sort?c!==sort:j>1)||undefined} style={c===sort?{"--share":ranked?ranks[row].reach/100:0} as CSSProperties:undefined}>{own&&thousands(scoreOf(p,c)??"")||"–"}</td>)}</tr>;
    })}</tbody>
  </table></div></div>;
}

export function PlayerDirectory({opening}: {opening:Filled[]}) {
  const params = useSearchParams();
  const input = useRef<HTMLInputElement>(null);
  const chips = useRef<HTMLDivElement>(null);
  const query = params.get("q") ?? "";
  const league = params.get("league") ?? "";
  const team = params.get("team") ?? "";
  const role = params.get("role") ?? "";
  const country = params.get("country") ?? "";
  const order = params.get("sort") ?? "";
  const sport = sportOrder.find(v=>v===params.get("sport")) ?? sportOfLeague(league);
  const shown = Math.max(pageSize,Number(params.get("shown")) || pageSize);
  const named = order==="az"||order==="za";

  // Cricket is read one competition at a time, except for a search, which looks through every cricketer.
  const cricket = sport==="cricket";
  const everyone = cricket&&Boolean(query)&&!order;
  const group = cricketGroups.find(g=>g.scopes.includes(league)) ?? cricketGroups[0];
  const scope = !cricket||everyone ? "" : group.scopes.includes(league) ? league : group.scopes[0];
  const ranking = scope==="rankings";
  const career = careerScopes.includes(scope)&&params.get("span")==="career";
  const rankFormat = careerScopes.find(v=>v===params.get("format")) ?? careerScopes[0];

  const active = [cricket?"":league,team,role,country].filter(Boolean).length;
  const listed = !ranking&&Boolean(sport||query||active||order);
  const {data:[people,stats],failed,retry} = usePlayerData<[PlayerSummary[],StatFile|RankingsFile]>(listed||ranking?"people":undefined,ranking?"cricket-rankings":cricket?(everyone?undefined:"cricket-"+scope):sport);
  const file = ranking?undefined:stats as StatFile|undefined;
  // Careers are kept for people still playing, so these are not all-time lists.
  const spanLabel = career?"career, current players":file?.season;
  const pool = useMemo(()=>{
    if(!people) return undefined;
    if(!sport) return people;
    if(everyone) return people.filter(p=>p.sport===sport);
    return file&&withScores(people,sport,file,scope||undefined,career).filter(p=>p.sport===sport);
  },[people,file,sport,scope,career,everyone]);

  const within = scope||league;
  const byLeague = useMemo(()=>(pool??[]).filter(p=>!within||everyone||p.teams.some(t=>t.league===within)),[pool,within,everyone]);
  const search = useMemo(()=>findPlayers(byLeague.filter(p=>(!role||role===roleGroup(p.sport,p.role)) && (!country||p.country===country) &&
    (!team||p.teams.some(t=>t.team===team&&(!within||t.league===within)))),query),[byLeague,role,country,team,within,query]);
  const table = sport&&!everyone;
  const metrics = table ? [...new Set([...tableColumns(sport,role,scope),...(scoreKeys[sport].includes(order)?[order]:[])])].filter(c=>!career||byLeague.some(p=>scoreOf(p,c))) : [];
  const sort = metrics.includes(order)?order:"";
  const results = useMemo(()=>named ? [...search.players].sort((a,b)=>(order==="az"?1:-1)*a.name.localeCompare(b.name,"en")) : sort ? sortByStat(search.players,sort) : search.players,[search,named,order,sort]);
  // Leaders open the page; any search, filter or sort replaces them with the list it asks for.
  const exploring = !query&&!team&&!role&&!country&&!order;
  const boards:Filled[] = useMemo(()=>!exploring||ranking?[]:!sport?(league?[]:opening):boardsFor(sport,within).map(board=>({board,season:scope?spanLabel:undefined,top:leaders(byLeague,board)})).filter(b=>b.top.length>2),[exploring,ranking,sport,league,within,opening,byLeague,scope,spanLabel]);
  const covered = sport&&!cricket&&boardLeagues[sport] || [];

  // The chosen sport can sit past the edge of a phone screen.
  useEffect(()=>{
    for(const strip of chips.current?.querySelectorAll<HTMLElement>('[role="tablist"]')??[]) {
      const chip = strip.querySelector<HTMLElement>('[aria-selected="true"]');
      if(chip) strip.scrollLeft += chip.getBoundingClientRect().left-strip.getBoundingClientRect().left-(strip.clientWidth-chip.offsetWidth)/2;
    }
  },[sport,scope]);

  function update(values:Record<string,string>, clear=false) {
    const next = new URLSearchParams(clear ? "" : window.location.search);
    next.delete("shown");
    for (const [key,value] of Object.entries(values)) {
      if(value) next.set(key,value); else next.delete(key);
    }
    window.history.replaceState(null,"",window.location.pathname+(next.size ? "?"+next : ""));
  }
  function openBoard(board:Board) {
    const next = new URLSearchParams({sport:board.sport,league:board.league,...(career?{span:"career"}:{}),...(boardRole[board.stat]?{role:boardRole[board.stat]}:{}),sort:board.stat});
    // A new history entry, so Back returns to the boards.
    window.history.pushState(null,"",window.location.pathname+"?"+next);
    window.scrollTo({top:0});
  }
  function select(key:string, label:string, value:string, options:string[]) {
    const items = [...new Set(options.filter(Boolean))].sort((a,b)=>a.localeCompare(b,"en"));
    if(items.length<2&&!value) return null;
    return <select aria-label={label} value={value} data-on={value?true:undefined} onChange={e=>update({[key]:e.target.value,...(key==="league"?{team:"",role:"",country:""}:{})})}>
      <option value="">{label}</option>
      {items.map(item=><option key={item} value={item}>{key==="league"?competitionNames[item]:item}</option>)}
    </select>;
  }
  const count = `${results.length.toLocaleString("en-US")} ${results.length===1?"player":"players"}`;
  const title = search.fuzzy&&results.length ? `Closest to “${query.trim()}”`
    : sort&&within&&!query ? `${competitionNames[within]} · ${sort}` : count;
  const international = scope!==""&&!["Leagues","Domestic"].includes(group.name);

  return <div className={s.page} style={sport&&theme(sport)}>
    <h1 className="sr-only">Players</h1>
    <div className={s.toolbar}>
      <Back fallback="/"/>
      <SearchField ref={input} value={query} label="Search players" placeholder="Player, club, country or role" onFocus={()=>loadPlayerData("people")} onChange={e=>update({q:e.target.value})} onClear={()=>{update({q:""});input.current?.focus();}}/>
      <Link href="/players/compare" className={s.share} aria-label="Compare players"><SwapHorizIcon size={20}/><span>Compare</span></Link>
    </div>
    <div ref={chips}>
      <FilterChips label="Filter by sport" className={s.chips} options={sportLabels} selected={sport?sports[sport][0]:sportLabels[0]} accent={sport?"var(--sport)":undefined} onSelect={label=>update({q:query,sport:sportOrder.find(v=>sports[v][0]===label)??""},true)}/>
      {scope&&<>
        <UnderlineTabs tabs={cricketGroups.map(g=>({id:g.name,label:g.name.toUpperCase()}))} activeIndex={cricketGroups.indexOf(group)} onChange={i=>update({sport:"cricket",league:cricketGroups[i].scopes[0]},true)} label="Kind of cricket" accent="var(--sport)" className={s.tabs}/>
        <div className={s.scopes}>
          <FilterChips label="Competition" className={s.miniChips} options={group.scopes.map(l=>competitionNames[l])} selected={competitionNames[scope]} accent="var(--sport)" onSelect={name=>update({sport:"cricket",league:group.scopes.find(l=>competitionNames[l]===name)!,...(career&&group===cricketGroups[0]?{span:"career"}:{})},true)}/>
          {careerScopes.includes(scope)&&<FilterChips label="Figures from" className={s.miniChips} options={[file?.season??"2026","Career"]} selected={career?"Career":file?.season??"2026"} accent="var(--sport)" onSelect={v=>update({span:v==="Career"?"career":""})}/>}
          {ranking&&<FilterChips label="Format" className={s.miniChips} options={careerScopes.map(f=>competitionNames[f])} selected={competitionNames[rankFormat]} accent="var(--sport)" onSelect={v=>update({format:careerScopes.find(f=>competitionNames[f]===v)!})}/>}
        </div>
      </>}
      {exploring&&covered.length>1&&<FilterChips label="Leaders by league" className={s.chips} options={covered.map(l=>competitionNames[l])} selected={competitionNames[league||covered[0]]} accent="var(--sport)" onSelect={name=>update({league:covered.find(l=>competitionNames[l]===name)??""})}/>}
    </div>
    {!listed&&!ranking&&<YourPlayers/>}
    {(listed||ranking)&&failed&&<LoadFailed onRetry={retry}/>}
    {ranking&&!failed&&(people&&stats?<Rankings people={people} file={stats as RankingsFile} format={rankFormat}/>:<Skeleton kind="boards"/>)}
    {listed&&!pool&&!failed&&<Skeleton kind={exploring&&sport?"boards":"list"}/>}
    {!!boards.length&&<>
      <Stage leads={boards.map(({board,top})=>({p:top[0],stat:board.stat,value:scoreOf(top[0],board.stat)!,from:sport?top[0].teams[0].team:competitionNames[board.league]}))}/>
      <div className={s.boards} data-strip={sport?true:undefined}>{boards.map(({board,top,season},i)=><BoardPanel key={board.league+board.stat+season} title={board.stat} note={[competitionNames[board.league],season].filter(Boolean).join(" ")} sport={board.sport} rows={placed(top,board.stat)} order={i} onAll={()=>openBoard(board)}/>)}</div>
    </>}
    {listed&&pool&&<>
      <div className={s.listHead}>
        <h2 aria-live="polite">{title}{scope&&spanLabel&&<small>{sort?`${career?"Current players":spanLabel} · ${count}`:`${competitionNames[scope]} ${spanLabel}`}</small>}</h2>
        {(query||active>0||order)&&<button type="button" onClick={()=>update({sport:sport??"",...(scope?{league:scope}:{}),...(career?{span:"career"}:{})},true)}>Reset</button>}
      </div>
      <div className={s.choices}>
        {!cricket&&select("league","All leagues",league,pool.flatMap(p=>p.teams.map(t=>t.league)))}
        {select("team",international?"All countries":"All teams",team,byLeague.flatMap(p=>p.teams.filter(t=>!within||t.league===within).map(t=>t.team)))}
        {select("role","All roles",role,sport?byLeague.map(p=>roleGroup(p.sport,p.role)??""):[])}
        {sport!=="basketball"&&!international&&select("country","All countries",country,byLeague.map(p=>p.country??""))}
        <select aria-label="Sort players" value={named||sort?order:""} data-on={order?true:undefined} onChange={e=>update({sort:e.target.value})}>
          <option value="">{query?"Best match":"Top players"}</option>
          {metrics.map(metric=><option key={metric} value={metric}>{metric}</option>)}
          <option value="az">Name A–Z</option>
          <option value="za">Name Z–A</option>
        </select>
      </div>
      {!!results.length&&(table?<PlayerTable players={results.slice(0,shown)} columns={metrics} sort={sort} league={within} team={team} onSort={stat=>update({sort:stat})}/>
        :<PlayerRows players={results.slice(0,shown)} league={everyone?undefined:league} team={team}/>)}
      {!results.length && <div className={s.empty}><p>No players found{query&&<> for “{query.trim()}”</>}.</p>
        {(sport||active>0)&&query&&<button type="button" onClick={()=>update({q:query,sport:scope?"cricket":""},true)}>{scope?"Search all cricketers":"Search every sport"}</button>}</div>}
      {results.length>shown && <button className={s.more} onClick={()=>update({shown:String(shown+pageSize)})}>Show more players</button>}
    </>}
    {(!sport||cricket)&&<CricketCredit/>}
  </div>;
}
