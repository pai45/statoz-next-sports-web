import Link from "next/link";
import type { ReactNode } from "react";

import type { SportMatch } from "@/domain/matches";
import type { Sport } from "@/domain/sports";
import { publicAsset } from "@/shared/config/base-path";

import { TeamBadge } from "../components/team-badge";
import type { About } from "../pick-titles";
import { AskGlyph } from "./glyphs";
import { useStart } from "./hero";
import { css, markIcon, markText } from "./parts";
import type { CoinMark, YourAnswer } from "./your-match";
import c from "./covers.module.css";

/** Each game keeps one colour: gold is the coin contest, violet the free quiz, lime fantasy, cyan the picks, steel the board. */
export type Tone = "gold" | "violet" | "lime" | "cyan" | "steel";
export type TagKind = "open" | "price" | "live" | "ready" | "won" | "shut" | "demo";
/** What is behind a cover: `run` makes the whole cover the button, `href` only its corner. */
type Look = { label: string } & ({ run: () => void; href?: undefined } | { href: string; run?: undefined });

/**
 * Everything playable on a match is a game cover, as on the Quiz tab: the
 * game's name in lights over its sport's ground, a tag that says where it stands, art
 * made from this match, and one way in. A game still to play says PLAY; one
 * already played is tapped anywhere, so it carries no button and no footer.
 */
export function Cover({ sport, tone, title, name = title ?? "", about, tag, kind = "open", look, children, foot }: { /** Whose ground is behind it. */ sport: Sport; tone: Tone; title?: string | null; /** Read out where the title is left out. */ name?: string; /** Only where covers of several matches stand together. */ about?: About; tag?: ReactNode; kind?: TagKind; look?: Look; children: ReactNode; foot?: ReactNode }) {
  const all = look && { className: c.all, "aria-label": `${name}: ${look.label}` };
  return (
    <article className={c.cover} data-tone={tone} data-kind={kind} aria-label={about ? `${name} ${about.text}` : name}>
      <span className={c.world} style={css({ "--world": `url("${publicAsset(`/assets/backgrounds/hub/${sport}-wide.svg`)}")` })} aria-hidden="true" />
      <header>
        {title ? <h3>{title.split(/(\d[\d.,]*)/).map((part, index) => (index % 2 ? <span key={index}>{part}</span> : part))}</h3> : null}
        {about ? <span className={c.about}>{about.teams ? about.teams.map((team) => <TeamBadge key={team.id} team={team} size={28} />) : about.text}{about.starts ? <Start at={about.starts} /> : null}</span> : null}
        {tag ? <span className={c.tag}>{tag}</span> : null}
        {look && all ? look.href ? <Link {...all} data-corner href={look.href} /> : <button type="button" {...all} onClick={look.run} /> : null}
      </header>
      <div className={c.art}>{children}</div>
      {foot ? <footer>{foot}</footer> : null}
    </article>
  );
}

/** When something starts, in the player's own time. */
export const Start = ({ at }: { at: string }) => <time dateTime={at}>{useStart(at)}</time>;

/** The way in. The slashes are the same three as on the Quiz tab's PLAY. */
export const Go = ({ children }: { children: ReactNode }) => <><span>{children}</span><i aria-hidden="true" /></>;

export const Oz = () => (
  <svg className={c.oz} viewBox="0 0 21 20" aria-hidden="true"><path fill="currentColor" d="M13.242 8.933 11.109 6.8H8.975L6.842 8.933v2.134L8.975 13.2h2.132l2.134-2.133ZM15.885 0a4.1 4.1 0 0 1 3.531 2.068c.390.615.584 1.304.584 2.068l.057 8.877h-5.39l-.040-7.662H5.361l.040 7.662H0V4.141c0-.764.165-1.458.536-2.073A4.1 4.1 0 0 1 4.095 0ZM20.043 14.664v-.051h-20v.070c0 .961.165 1.832.536 2.649A4.3 4.3 0 0 0 4.138 20h11.81a4.3 4.3 0 0 0 3.559-2.721c.370-.817.536-1.687.536-2.615Z" /></svg>
);

export type BoardLook = "empty" | "mine" | "final" | "sealed";

/** The stadium scoreboard: your score, or the real one. A tick or a cross between the tiles says how yours did. */
export function Board({ match, home, away, look, mark, label }: { match: SportMatch; home: ReactNode; away: ReactNode; look: BoardLook; mark?: CoinMark; label?: string }) {
  const told = mark ? markIcon[mark] : null;
  return (
    <div className={c.board} data-look={look} data-mark={mark}>
      <div className={c.tiles} role={label ? "img" : undefined} aria-label={label && told && mark ? `${label}, ${markText[mark]}` : label} aria-hidden={label ? undefined : true}>
        <TeamBadge team={match.home} size={54} /><b>{home}</b>{told ? <i><svg viewBox="0 0 24 24" aria-hidden="true">{told}</svg></i> : <em />}<b>{away}</b><TeamBadge team={match.away} size={54} />
      </div>
    </div>
  );
}

/**
 * What a quiz without a score is about, as medals to win. A cover sells the
 * game, so the questions themselves wait inside; once played, each medal
 * says how its answer is doing.
 */
export function Medals({ answers }: { answers: YourAnswer[] }) {
  return (
    <ul className={c.medals}>
      {answers.map(({ id, glyph, label, answer, mark }, index) => {
        const told = mark === "right" || mark === "wrong" || mark === "on" || mark === "off";
        return (
          <li key={id} data-mark={mark} style={css({ "--i": index })} aria-label={answer ? `${label}: ${answer}, ${markText[mark]}` : undefined} aria-hidden={answer ? undefined : true}>
            <AskGlyph name={glyph} />
            {told ? <i aria-hidden="true"><svg viewBox="0 0 24 24">{markIcon[mark]}</svg></i> : null}
          </li>
        );
      })}
    </ul>
  );
}

/** What there is to win, in one figure. */
export const Prize = ({ coins, xp }: { coins?: number; xp?: number }) => <span className={c.count}>{coins ? <><b><Oz />{coins.toLocaleString("en-GB")}</b>to win</> : <><b>+{xp}</b>XP</>}</span>;

export { c as coverStyles };
