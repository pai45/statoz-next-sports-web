import { mainSpots, spotPlaces, type PlayerMap } from "@/domain/players";
import { css } from "./parts";
import { Panel } from "./panel";
import n from "./profile.module.css";

export type Fact = { label:string; value:string; extra?:string };

/** Who the player is, and for footballers where they line up. */
export function Facts({facts, map, order}: {facts:Fact[]; map?:PlayerMap; order?:number}) {
  const spots = mainSpots(map);
  return <Panel order={order}><div className={n.profile} data-spots={spots.length>0||undefined}>
    <dl className={n.facts} data-count={facts.length}>{facts.map(f=><div key={f.label}><dt>{f.label}</dt><dd>{f.value}{f.extra&&<small>{f.extra}</small>}</dd></div>)}</dl>
    {spots.length>0&&<div className={n.spots}>
      <div><h2>Position</h2><ol>{spots.map((x,i)=><li key={x.spot} data-main={!i||undefined}>{spotPlaces[x.spot].name}<small>{x.starts} {x.starts===1?"start":"starts"}</small></li>)}</ol></div>
      <div className={n.miniPitch} aria-hidden>
        <svg viewBox="0 0 68 92"><path d="M0 46h68M14 0v16h40V0M25 0v6h18V0M14 92V76h40v16M25 92v-6h18v6"/><circle cx="34" cy="46" r="9"/></svg>
        {spots.map((x,i)=><b key={x.spot} data-main={!i||undefined} style={css({left:spotPlaces[x.spot].left+"%",top:spotPlaces[x.spot].top+"%"})}>{x.spot}</b>)}
      </div>
    </div>}
  </div></Panel>;
}
