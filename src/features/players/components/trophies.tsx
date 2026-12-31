import type { TrophyShelf } from "@/domain/players";
import { TeamBadge } from "@/features/matches/components/team-badge";
import { Panel } from "./panel";
import n from "./profile.module.css";

const Cup = () => <svg viewBox="0 0 24 24" aria-hidden><path d="M7 3h10v2h4v3a5 5 0 0 1-4.3 4.95A5 5 0 0 1 13 15.9V18h3v3H8v-3h3v-2.1a5 5 0 0 1-3.7-2.95A5 5 0 0 1 3 8V5h4V3Zm0 4H5v1a3 3 0 0 0 2 2.83V7Zm10 0v3.83A3 3 0 0 0 19 8V7h-2Z"/></svg>;

/** The cabinet: what was won, and where. */
export function Trophies({shelves, awards, order}: {shelves:TrophyShelf[]; awards?:boolean; order?:number}) {
  const total = shelves.reduce((all,t)=>all+t.won.reduce((sum,w)=>sum+w.seasons.length,0),0);
  return <Panel id="trophies" order={order} title={awards?"Honours":"Trophies"} aside={<b className={n.haul}><Cup/>{total}</b>}>
    <div className={n.cabinet} data-awards={awards||undefined}>{shelves.map((t,i)=><section key={(t.team??"")+i}>
      {t.team&&t.badge&&<h3><TeamBadge team={t.badge} size={34}/>{t.team}</h3>}
      <ul>{t.won.map(w=><li key={w.name}><b>{w.seasons.length}</b><span>{w.name}<small>{w.seasons.join(" · ")}</small></span></li>)}</ul>
    </section>)}</div>
  </Panel>;
}
