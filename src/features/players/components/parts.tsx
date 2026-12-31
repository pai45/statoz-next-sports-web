import type { CSSProperties } from "react";
import { readableOnDark } from "@/features/matches/components/football-momentum-chart";
import { kitColors } from "@/features/matches/match-page/colors";
import n from "./profile.module.css";

export const css = (vars: Record<string, string | number>) => vars as CSSProperties;

/** Two or three views of one card, side by side. */
export function Switch({options, value, onChange, label}: {options:string[]; value:string; onChange:(next:string)=>void; label:string}) {
  return <div className={n.switch} role="group" aria-label={label}>{options.map(o=><button key={o} type="button" aria-pressed={o===value} onClick={()=>onChange(o)}>{o}</button>)}</div>;
}
/** A club's main colour, lifted until it shows on the dark. */
export function clubTone(color?:string, second?:string) {
  const found = color&&kitColors({color, secondaryColor:second??color})[0];
  return found ? readableOnDark(found) : undefined;
}
export const Ball = () => <svg viewBox="0 0 20 20" aria-hidden><circle cx="10" cy="10" r="8.4" fill="#fff"/><path d="m10 6.2 3.6 2.6-1.4 4.2H7.8L6.4 8.8Z" fill="#0d111a"/><path d="M10 6.2V2M13.6 8.8l4-1.2M12.2 13l2.4 3.4M7.8 13l-2.4 3.4M6.4 8.8l-4-1.2" stroke="#0d111a" strokeWidth="1.3"/></svg>;
