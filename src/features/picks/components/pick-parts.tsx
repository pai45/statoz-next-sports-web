import { Oz } from "@/features/matches/match-page/covers";
import { formatInt } from "@/shared/utils";

import k from "./pick-look.module.css";

/** A title whose figures stand a little apart. */
export const Lit = ({ children }: { children: string }) => children.split(/(\d[\d.,]*)/).map((part, index) => (index % 2 ? <span key={index}>{part}</span> : part));

export type SwapEnd = "won" | "lost" | "refunded";

/** Your coins in, and what they come back as. A refund and a loss are the one figure. */
export function Swap({ stake, back, end }: { stake: number; back: number; end?: SwapEnd }) {
  const said = end === "refunded" ? `${formatInt(back)} Oz back` : end === "lost" ? `${formatInt(stake)} Oz lost` : `${formatInt(stake)} Oz in, ${formatInt(back)} Oz ${end ? "back" : "to win"}`;
  return (
    <span className={k.swap} data-end={end} role="img" aria-label={said}>
      {end === "refunded" || end === "lost" ? null : <><span><Oz />{formatInt(stake)}</span><i /></>}
      <b><Oz />{end === "lost" ? `−${formatInt(stake)}` : formatInt(back)}</b>
    </span>
  );
}

export { k as lookStyles };
