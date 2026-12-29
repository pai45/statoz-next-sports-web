import Link from "next/link";
import { ChevronRightIcon } from "@statoz/design-system/web";
import type { SportTeam } from "@/domain/matches";
import { matchColumns, matchFigure, shortDate, type Player, type PlayerMatch } from "@/domain/players";
import { TeamBadge } from "@/features/matches/components/team-badge";
import { fixtureName, opponentCode, results } from "./form-chart";
import s from "./players.module.css";

export type Crests = Record<string,SportTeam>;

/** Match by match, one column per stat. Rows with a report in the app open it. */
export function MatchLog({player:p, matches, crests, brief}: {player:Pick<Player,"id"|"sport"|"role">; matches:PlayerMatch[]; crests:Crests; brief?:boolean}) {
  const all = matchColumns(p.sport,p.role);
  // A column nobody would miss: nothing in it all season.
  const used = all.filter((c,i)=>i<(p.sport==="cricket"?2:3)||matches.some(m=>m.line?.[c.stat]));
  const columns = brief ? used.slice(0,p.sport==="cricket"?4:3) : used;
  const wide = p.sport==="cricket"?3:2;
  const lined = matches.some(m=>m.line);
  const scored = matches.some(m=>m.result||m.score);
  return <div className={s.scroll}><table className={s.log}>
    <thead><tr><th scope="col">{p.sport==="motorsport"?"Race":"Match"}</th>{scored&&<th scope="col">Result</th>}{lined?columns.map((c,i)=><th key={c.stat} scope="col" data-extra={i>wide||undefined}><abbr title={c.stat}>{c.short}</abbr></th>):<th scope="col">Stats</th>}<td className={s.go}/></tr></thead>
    <tbody>{matches.map(m=>{
      const crest = crests[opponentCode(m)];
      const href = m.archive ? undefined : `/matches/${m.id}`+(m.box?"?report=BOX+SCORE#stats":"/players/"+p.id);
      return <tr key={m.id}>
        <th scope="row"><span className={s.fixture}>{crest&&<TeamBadge team={crest} size={28}/>}<span>
          {href?<Link href={href} prefetch={false}>{fixtureName(m)}</Link>:<b>{fixtureName(m)}</b>}
          <small>{shortDate(m.date)}{m.partial?" · Partial":""}</small></span></span></th>
        {scored&&<td><span className={s.outcome}>{m.result&&<i data-result={m.result} role="img" aria-label={results[m.result]}>{m.result}</i>}{m.score}</span></td>}
        {lined?columns.map((c,i)=>{const v=matchFigure(p.sport,m,c.stat);return <td key={c.stat} data-extra={i>wide||undefined} data-none={["0","–","0-0"].includes(v)||undefined}>{v}</td>;}):<td>{m.summary}</td>}
        <td className={s.go}>{href&&<ChevronRightIcon size={16} aria-hidden/>}</td>
      </tr>;
    })}</tbody>
  </table></div>;
}
