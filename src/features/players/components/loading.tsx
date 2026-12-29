import { Skeleton } from "./identity";
import s from "./players.module.css";

export function PlayersLoading({kind}: {kind:"boards"|"duel"}) {
  return <div className={s.page}><Skeleton kind={kind}/></div>;
}
