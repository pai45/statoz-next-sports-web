"use client";

import Link from "next/link";
import type { ReactNode } from "react";

import { colors, liftForContrast } from "@statoz/design-system/web";
import type { SportMatch, SportTeam } from "@/domain/matches";
import { marketCanBuy, ticketAnswers, ticketRoom, type PickMarket, type PickOutcome, type PickPosition } from "@/domain/predictions";
import { useAuthSession } from "@/features/auth";
import { usePickTrading } from "@/features/picks/components/pick-trading";
import { selectPositionsForMarket, usePicks } from "@/features/picks/state/picks-store";

import { MarketOutcomeMark, hasMarketOutcomeMark } from "../components/market-outcome-mark";
import { TeamBadge } from "../components/team-badge";
import { editorialPercentageInk } from "../editorial-accent";
import { isDrawOutcome, kindOf, teamForMarketOutcome } from "../market-team";
import { isDemoPick, pickTitle, type About } from "../pick-titles";
import { shortTeamName } from "../short-names";
import { Go, Oz, Start } from "./covers";
import { picksFor } from "./match-picks";
import { css } from "./parts";
import t from "./picks.module.css";

/** This match's picks, bought and claimed right here. */
export function Picks({ match }: { match: SportMatch }) {
  const markets = picksFor(match);
  const picks = usePicks();
  const { isAuthenticated } = useAuthSession();
  const { openTrade, claim, overlays } = usePickTrading();
  if (!markets.length) return null;
  return (
    <>
      <div className={t.line}>{markets.map((market) => <PickCover key={market.id} market={market} positions={isAuthenticated ? selectPositionsForMarket(picks, market.id) : []} onPick={openTrade} onClaim={claim} />)}</div>
      {overlays}
    </>
  );
}

const fillOf = (outcome: PickOutcome) => liftForContrast(outcome.color ?? colors.accent.cyan, { against: colors.fixture.base });
/** The figures are large and heavy, so white still reads on a bright red, as it does on a dark one. */
const inkOn = (fill: string) => editorialPercentageInk(fill, 0.25);
/** Only what the odds themselves cannot say. */
const tags: Partial<Record<NonNullable<PickMarket["status"]>, string>> = { live: "Live", voided: "Refunded", unresolved: "Checking", closed: "Closed" };
/** Coins in play, to three figures at most: 8.5K, 96.5K, 412K. */
const inShort = (coins: number) => (coins < 1000 ? String(coins) : `${(coins / 1000).toFixed(coins < 99950 ? 1 : 0).replace(".0", "")}K`);

type PickCoverProps = {
  market: PickMarket;
  positions: PickPosition[];
  onPick: (market: PickMarket, outcomeId: string) => void;
  onClaim: (position: PickPosition) => void;
  /** Which match, race or season it is on, where that is not the page itself. */
  about?: About;
  /** The side whose page it is on, so that it is one of the answers. */
  team?: SportTeam;
  /** The most answers to show; the rest are on the pick's own page. */
  most?: number;
};

/**
 * A pick as a small ticket. Its answers stand side by side, split like the two
 * sides of a match ticket, so two of them fill it as well as three or four do.
 * The stub holds everything else: when it starts, how it stands, the claim, and
 * the way to the pick's own page. It brings its own size to any line of cards.
 */
export function PickCover({ market, positions, onPick, onClaim, about, team, most = 4 }: PickCoverProps) {
  const open = marketCanBuy(market);
  const settled = market.status === "settled";
  // A result to collect, a winning one first. Only coins that come back are gold.
  const waiting = positions.filter((position) => position.status === "settleable");
  const claimable = waiting.find((position) => position.outcomeId === market.resolvedOutcomeId) ?? waiting[0];
  const collect = !claimable ? null : !settled ? "Refund" : claimable.outcomeId === market.resolvedOutcomeId ? "Claim" : "Result";
  // Home, draw, away: the way the score reads.
  const draw = market.outcomes.filter((outcome) => isDrawOutcome(market, outcome));
  const sides = market.outcomes.filter((outcome) => !draw.includes(outcome));
  const every = draw.length && sides.length === 2 ? [sides[0], ...draw, sides[1]] : market.outcomes;
  // Cut short, it still shows the answer that came in and the one you backed.
  const matters = (outcome: PickOutcome) => (settled && market.resolvedOutcomeId === outcome.id) || positions.some((position) => position.outcomeId === outcome.id);
  const kept = new Set([...every.filter(matters), ...every.filter((outcome) => !matters(outcome))].slice(0, most));
  // A whole league of answers: the likeliest, and one more or the way to all of them.
  const own = team && market.outcomes.find((outcome) => shortLabel(market, outcome) === shortTeamName(market.sport, team));
  const { shown, others } = ticketAnswers(market, positions, own?.id);
  const outcomes = others.length ? shown : every.filter((outcome) => kept.has(outcome));
  const more = others.length > 0 && shown.length < ticketRoom, count = outcomes.length + (more ? 1 : 0);
  // Crests say which match it is, but not which season. A race or a season is named in the title, or else on the stub.
  const crests = every.some((outcome) => hasMarketOutcomeMark(market, outcome));
  const asked = pickTitle(market);
  const title = asked ?? (about && !about.teams && (market.type === "future" || !crests) ? about.text : null);
  const tag = (market.status && tags[market.status]) || (isDemoPick(market) ? "Demo" : null);
  return (
    <article className={t.ticket} data-kind={collect && collect !== "Result" ? "ready" : market.status === "live" ? "live" : open ? "open" : "shut"} aria-label={about ? `${market.question} ${about.text}` : market.question}>
      {title ? <h3 className={t.title}>{title.split(/(\d[\d.,/]*)/).map((part, index) => (index % 2 ? <span key={index}>{part}</span> : part))}</h3> : null}
      <div className={t.sides} data-count={count}>
        {outcomes.map((outcome) => {
          const fill = fillOf(outcome);
          const won = settled && market.resolvedOutcomeId === outcome.id;
          const label = shortLabel(market, outcome);
          const staked = positions.filter((position) => position.outcomeId === outcome.id).reduce((sum, position) => sum + position.stakeOz, 0);
          const side = { className: t.side, style: css({ "--fill": fill, "--on": inkOn(fill), "--chance": outcome.probabilityPercent / 100 }), "data-held": staked > 0 || undefined };
          const face = <>
            <span className={t.mark}><Mark market={market} outcome={outcome} small={count > 3} />{staked ? <em aria-label={`Your pick, ${staked} coins`}><Oz />{inShort(staked)}</em> : null}</span>
            <span className={t.name} data-long={/\S{10}/.test(label) || (count > 3 && label.length > 10) || undefined}>{label}</span>
            <b>{won ? "Won" : `${outcome.probabilityPercent}%`}</b>
          </>;
          return open
            ? <button key={outcome.id} type="button" {...side} aria-label={`Pick ${outcome.label}, ${outcome.probabilityPercent}% chance${staked ? `, you have ${staked} coins on it` : ""}`} onClick={() => onPick(market, outcome.id)}>{face}</button>
            : <div key={outcome.id} {...side} data-won={won || undefined} data-lost={(settled && !won) || undefined}>{face}</div>;
        })}
        {more ? <Link className={t.side} href={`/picks/${market.id}#more`} style={css({ "--fill": "#4a5d82", "--on": "#fff", "--chance": 0.3 })} aria-label={`${market.question} ${others.length} more to choose from`}><span className={t.name}>More {kindOf(market)}s</span><b>+{others.length}</b></Link> : null}
      </div>
      {claimable
        ? <button type="button" className={t.claim} onClick={() => onClaim(claimable)}><Go>{collect}</Go></button>
        : <Link className={t.stub} href={`/picks/${market.id}`} aria-label={`${market.question}: details`}>
          {about && !crests && title !== about.text
            ? <span className={t.whose}>{about.teams ? about.teams.map((team) => <TeamBadge key={team.id} team={team} size={26} />) : about.text}</span>
            : market.volumeOz ? <span className={t.pot}><Oz />{inShort(market.volumeOz)}</span> : null}
          {about?.starts ? <Start at={about.starts} /> : tag ? <span className={t.tag}><i>{tag}</i></span> : outcomes.length < every.length ? <span>All {every.length}</span> : null}
        </Link>}
    </article>
  );
}

/** An answer in one or two words: Man City, Verstappen, Draw. */
export function shortLabel(market: PickMarket, outcome: PickOutcome): string {
  if (isDrawOutcome(market, outcome)) return "Draw";
  const team = teamForMarketOutcome(market, outcome);
  if (team) return shortTeamName(market.sport, team);
  return /^(motorsport|tennis)$/.test(market.sport) && /^\p{Lu}\S+ \p{Lu}/u.test(outcome.label) ? outcome.label.replace(/^\S+ /, "") : outcome.label;
}

const signs: Array<[RegExp, ReactNode]> = [
  [/^yes$/i, <path key="yes" d="m5.5 12.5 4.3 4.3 8.7-9.6" />],
  [/^no$/i, <path key="no" d="m7 7 10 10M17 7 7 17" />],
  [/^over/i, <path key="over" d="M12 18V6.5M6.8 11.6 12 6.3l5.2 5.3" />],
  [/^under/i, <path key="under" d="M12 6v11.5M6.8 12.4 12 17.7l5.2-5.3" />],
];
const helmet = <path d="M4 15.5v-3a8 8 0 0 1 15.8-1.8L20.5 16H14l-2-4.2h7.9M4 15.5h10" />;
const shield = <path d="M12 3.8 5.2 6.3v5c0 4.2 2.8 7.2 6.8 8.9 4-1.7 6.8-4.7 6.8-8.9v-5Z" />;

/** The crest of a side, or a medal in the answer's colour (`--fill`) with a sign for it. Two by two there is only room for a small crest. */
export function Mark({ market, outcome, small = false }: { market: PickMarket; outcome: PickOutcome; small?: boolean }) {
  if (hasMarketOutcomeMark(market, outcome)) return <MarketOutcomeMark market={market} outcome={outcome} size={small ? 26 : 46} />;
  return small ? null : <span className={t.medal}><svg viewBox="0 0 24 24" aria-hidden="true">{signs.find(([label]) => label.test(outcome.label))?.[1] ?? (market.sport === "motorsport" ? helmet : shield)}</svg></span>;
}

export { t as pickStyles };
