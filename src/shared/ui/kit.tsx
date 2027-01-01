import Link from "next/link";
import type { CSSProperties, ReactNode } from "react";

import { ChevronLeftIcon } from "@statoz/design-system/web";

import styles from "./kit.module.css";

/**
 * The parts an ordinary page is made of. They hold no state and know no
 * feature, so any of them can use these. How to use them is in
 * docs/sports-web-design-patterns.md, "The kit".
 */

/** The page's own light: blue from the left, violet from the right. Its parent is positioned and isolated. */
export const Lights = () => <div className={styles.lights} aria-hidden />;

export function Page({ wide, center, full, label, scene, children }: {
  /** The full 72rem, for a page of cards. */
  wide?: boolean;
  /** One message and its button. */
  center?: boolean;
  /** It is the whole screen, with no bars around it. */
  full?: boolean;
  label?: string;
  /** The picture behind the top of the page, as its address, and the two colours of light on it: blue and violet unless told. */
  scene?: { picture: string; left?: string; right?: string };
  children: ReactNode;
}) {
  return (
    <div className={styles.page} data-kit-page data-center={center || undefined} data-full={full || undefined} role={label ? "region" : undefined} aria-label={label}>
      <Lights />
      {scene ? <div className={styles.scene} style={{ "--world": `url("${scene.picture}")`, "--left": scene.left, "--right": scene.right } as CSSProperties} aria-hidden /> : null}
      <div className={styles.width} data-wide={wide || undefined}>{children}</div>
    </div>
  );
}

export function Head({ title, back, backLabel, end }: { title: string; back: string; backLabel: string; end?: ReactNode }) {
  return (
    <header className={styles.head}>
      <Link href={back} className={styles.back} aria-label={backLabel}><ChevronLeftIcon size={28} aria-hidden /></Link>
      <h1 className={styles.title}>{title}</h1>
      {end ? <div className={styles.end}>{end}</div> : null}
    </header>
  );
}

/** Tabs that are pages of their own. */
export function TabLinks({ label, items, current }: { label: string; items: readonly { id: string; label: string; href: string }[]; current: string }) {
  return (
    <nav className={styles.tabs} aria-label={label}>
      {items.map((item) => <Link key={item.id} href={item.href} replace scroll={false} className={styles.tab} aria-current={item.id === current ? "page" : undefined}>{item.label}</Link>)}
    </nav>
  );
}

/** Tabs within a page. Always words: an icon alone does not say what is behind it. */
export function Tabs<Id extends string>({ label, items, selected, panel, onSelect }: { label: string; items: readonly { id: Id; label: string }[]; selected: Id; /** The id of what they switch. */ panel: string; onSelect: (id: Id) => void }) {
  return (
    <div
      className={styles.tabs}
      role="tablist"
      aria-label={label}
      onKeyDown={(event) => {
        const at = items.findIndex((item) => item.id === selected), last = items.length - 1;
        const to = { ArrowLeft: at ? at - 1 : last, ArrowRight: at === last ? 0 : at + 1, Home: 0, End: last }[event.key];
        if (to === undefined) return;
        event.preventDefault();
        onSelect(items[to].id);
        event.currentTarget.querySelectorAll<HTMLElement>("[role=tab]")[to]?.focus();
      }}
    >
      {items.map((item) => (
        <button key={item.id} type="button" role="tab" id={`${panel}-${item.id}`} className={styles.tab} aria-selected={item.id === selected} aria-controls={panel} tabIndex={item.id === selected ? 0 : -1} onClick={() => onSelect(item.id)}>{item.label}</button>
      ))}
    </div>
  );
}

/** One of a few. */
export function Chips<Id extends string>({ label, items, selected, onSelect }: { label: string; items: readonly { id: Id; label: string }[]; selected: Id; onSelect: (id: Id) => void }) {
  return (
    <div className={styles.chips} role="group" aria-label={label}>
      {items.map((item) => <button key={item.id} type="button" aria-pressed={item.id === selected} onClick={() => onSelect(item.id)}>{item.label}</button>)}
    </div>
  );
}

export const Group = ({ title, children }: { title: string; children: ReactNode }) => <section className={styles.group}><h2>{title}</h2><ul className={styles.rows}>{children}</ul></section>;

export type RowTone = "hit" | "miss" | "gold" | "live";

/** One plate: what it is on the left, how it ended on the right. With an address all of it is the link. */
export function Row({ mark, title, note, value, tone, under, href, action }: {
  mark: ReactNode;
  title: string;
  note?: ReactNode;
  value?: ReactNode;
  tone?: RowTone;
  under?: ReactNode;
  href?: string;
  /** Said of the link, when its words do not say where it goes. */
  action?: string;
}) {
  const body = (
    <>
      <i className={styles.mark} aria-hidden>{mark}</i>
      <span><strong>{title}</strong>{note ? <small>{note}</small> : null}</span>
      <span>{value === undefined ? null : <em data-tone={tone}>{value}</em>}{under ? <small>{under}</small> : null}</span>
    </>
  );
  return <li>{href ? <Link href={href} className={styles.row} title={action}>{body}</Link> : <div className={styles.row}>{body}</div>}</li>;
}

type Press = { href: string; onPress?: undefined; disabled?: undefined } | { href?: undefined; onPress: () => void; disabled?: boolean };

/** The one main button of a screen. */
export function Key({ children, href, onPress, disabled }: Press & { children: ReactNode }) {
  return href === undefined
    ? <button type="button" className={styles.key} disabled={disabled} onClick={onPress}>{children}</button>
    : <Link href={href} className={styles.key}>{children}</Link>;
}

/** Words to press, for everything that is not the main thing. */
export function Quiet({ children, href, onPress }: Press & { children: ReactNode }) {
  return href === undefined
    ? <button type="button" className={styles.quiet} onClick={onPress}>{children}</button>
    : <Link href={href} className={styles.quiet}>{children}</Link>;
}

export const Medal = ({ children, style }: { children: ReactNode; style?: CSSProperties }) => <span className={styles.medal} style={style} aria-hidden>{children}</span>;

/** Nothing here yet: one line, and the way to put something here. */
export const Empty = ({ icon, children, action }: { icon: ReactNode; children: ReactNode; action: ReactNode }) => <div className={styles.empty}><Medal>{icon}</Medal><p>{children}</p>{action}</div>;
