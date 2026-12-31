import type { ReactNode } from "react";
import { ChevronRightIcon } from "@statoz/design-system/web";
import s from "./players.module.css";

/** The cut-corner plate used by the league tables, with an optional title and action. */
export function Panel({id, title, note, action, onAction, aside, order, className, children}: {
  id?:string;
  title?:string; note?:string; action?:string; onAction?:()=>void; aside?:ReactNode; order?:number; className?:string; children:ReactNode;
}) {
  return <section id={id} className={[s.panel,className].filter(Boolean).join(" ")} style={order?{order}:undefined}><div>
    {title&&<header className={s.panelHead}><h2>{title}{note&&<small>{note}</small>}</h2>
      {aside}
      {action&&<button type="button" onClick={onAction}>{action}<ChevronRightIcon size={16}/></button>}
    </header>}
    {children}
  </div></section>;
}
