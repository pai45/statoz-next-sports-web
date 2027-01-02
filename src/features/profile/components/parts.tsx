import Link from "next/link";
import type { CSSProperties, ReactNode } from "react";

import { ChevronRightIcon } from "@statoz/design-system/web";
import { Oz } from "@/features/matches/match-page/covers";
import { formatInt } from "@/shared/utils";

import s from "./parts.module.css";

/** Small things the pages of a profile share. */

export const Coins = ({ children, plain }: { children: ReactNode; /** White, for coins that went out. */ plain?: boolean }) => <b className={s.coins} data-plain={plain || undefined}><Oz />{children}</b>;
export const Xp = ({ children }: { children: ReactNode }) => <b className={s.xp}>{children}</b>;
/** "+250", "−84". */
export const signedCoins = (value: number) => `${value > 0 ? "+" : value < 0 ? "−" : ""}${formatInt(Math.abs(value))}`;

/** At the end of a title: what it comes to, and the way to all of it. */
export const More = ({ href, label, children }: { href: string; label?: string; children: ReactNode }) => <Link href={href} className={s.more} aria-label={label}>{children}<ChevronRightIcon size={18} aria-hidden /></Link>;

/** What can be done with what is on the stage. */
export const Acts = ({ items }: { items: readonly { label: string; icon: ReactNode; href: string; /** How many things wait for you there, and what they are called. */ waiting?: { count: number; name: string } }[] }) => <nav className={s.acts} aria-label="More of you">{items.map(({ label, icon, href, waiting }) => <Link key={href} href={href}>{icon}{label}{waiting?.count ? <em>{waiting.count}<span className="sr-only"> {waiting.name}</span></em> : null}</Link>)}</nav>;

/** `lit` of `of` small lamps. */
export const Lamps = ({ lit, of, tone }: { lit: number; of: number; tone: "fire" | "xp" }) => <span className={s.lamps} data-tone={tone} aria-hidden>{Array.from({ length: of }, (_, i) => <i key={i} data-on={i < lit || undefined} />)}</span>;

const teeth = 18;
/** Torn off on its right side. */
const torn = `polygon(9px 0, ${Array.from({ length: teeth + 1 }, (_, i) => `calc(100% - ${i % 2 ? 4 : 0}px) ${((100 * i) / teeth).toFixed(1)}%`).join(", ")}, 0 100%, 0 9px)`;
/** A night worth keeping: the stub of its ticket. */
export const Stub = ({ mark, value, title, note, href }: { mark: ReactNode; value?: ReactNode; title: string; note: string; href: string }) => (
  <li><Link href={href} className={s.stub} style={{ "--torn": torn } as CSSProperties}><span>{mark}<em>{value}</em></span><strong>{title}</strong><small>{note}</small></Link></li>
);

/** An icon on its plate, for the start of a row. */
export const Tile = ({ children, bad }: { children: ReactNode; bad?: boolean }) => <span className={s.tile} data-bad={bad || undefined}>{children}</span>;

/** Where a page will be, while the browser reads what is kept in it. */
export const Ghost = ({ height, width }: { height: number; width?: number | string }) => <span className={s.ghost} style={{ height, width }} aria-hidden />;

/** On or off, at once. */
export const Switch = ({ on, label, onFlip }: { on: boolean; label: string; onFlip: () => void }) => <button type="button" role="switch" aria-checked={on} aria-label={label} className={s.switch} onClick={onFlip}><i /></button>;
