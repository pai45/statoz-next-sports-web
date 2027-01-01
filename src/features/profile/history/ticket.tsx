import Link from "next/link";
import type { ReactNode } from "react";

import { css } from "@/features/matches/match-page/parts";
import type { CoinMark } from "@/features/matches/match-page/your-match";

import s from "./history.module.css";

/** Twelve teeth down the side where a ticket was torn. They follow its height; its width can be any. */
const teeth = Array.from({ length: 13 }, (_, index) => [index % 2 ? 4 : 0, (100 * index) / 12] as const);
const at = (x: string, y: number) => `${x} ${y.toFixed(2)}%`;
const tornRight = `polygon(9px 0, ${teeth.map(([deep, y]) => at(`calc(100% - ${deep}px)`, y)).join(", ")}, 0 100%, 0 9px)`;
const tornLeft = `polygon(100% 0, 100% calc(100% - 9px), calc(100% - 9px) 100%, ${teeth.toReversed().map(([deep, y]) => at(`${deep}px`, y)).join(", ")})`;

export type TicketKind = "ready" | "live" | "open" | "done" | "perfect";

/**
 * One thing you played: what it was about on the left, what came of it on the
 * stub. The stub stays on while it is open and is torn off once you have seen
 * the result.
 */
export function Ticket({ kind, torn = kind === "done" || kind === "perfect", wash, href, label, stub, children }: {
  kind: TicketKind;
  torn?: boolean;
  /** The colours it is lit in from its two ends. */
  wash?: [string, string?];
  /** Where all of it leads. Its stub can have a button of its own over that. */
  href?: string;
  label: string;
  stub: ReactNode;
  children: ReactNode;
}) {
  return (
    <li className={s.ticket} data-kind={kind} data-torn={torn || undefined} style={css({ "--a": wash?.[0] ?? "transparent", "--b": wash?.[1] ?? "transparent", "--torn-right": tornRight, "--torn-left": tornLeft })}>
      <div className={s.face}>{children}</div>
      <div className={s.stub}>{stub}</div>
      {href ? <Link href={href} className={s.all} aria-label={label} /> : null}
    </li>
  );
}

/** Something with a picture, its name, what it was and how it stands. */
export const Who = ({ picture, name, under, children }: { picture: ReactNode; name: string; under?: ReactNode; children?: ReactNode }) => (
  <span className={s.who}><i aria-hidden="true">{picture}</i><span><strong>{name}</strong>{children ? <small>{children}</small> : null}{under ? <small data-now>{under}</small> : null}</span></span>
);

/** Your answers as small lights: green was right, red was wrong, blue is in, dark is still to give. */
export const Lights = ({ marks, label }: { marks: CoinMark[]; label: string }) => (
  <span className={s.marks} role="img" aria-label={label} data-many={marks.length > 10 || undefined}>{marks.map((mark, index) => <i key={index} data-mark={mark} />)}</span>
);
