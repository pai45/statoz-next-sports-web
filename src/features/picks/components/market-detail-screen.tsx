"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type ReactNode } from "react";

import { InteractiveLineChart } from "@statoz/design-system/web";
import type { SportMatch } from "@/domain/matches";
import { marketCanBuy, outcomeFor, payoutForShares, positionIsFinal, type PickMarket, type PickOutcome, type PickPosition } from "@/domain/predictions";
import { useAuthSession } from "@/features/auth";
import { MarketOutcomeMark, hasMarketOutcomeMark } from "@/features/matches/components/market-outcome-mark";
import { Heading } from "@/features/matches/components/feed-parts";
import { TeamBadge } from "@/features/matches/components/team-badge";
import { Go, Oz, coverStyles as c } from "@/features/matches/match-page/covers";
import { Switch } from "@/features/matches/match-page/figures";
import { useStart } from "@/features/matches/match-page/hero";
import { minuteText } from "@/features/matches/match-page/labels";
import { picksFor } from "@/features/matches/match-page/match-picks";
import { Back, Section, css } from "@/features/matches/match-page/parts";
import { Mark, PickCover, pickStyles, shortLabel } from "@/features/matches/match-page/picks";
import s from "@/features/matches/match-page/match-page.module.css";
import { isDemoPick, pickAbout } from "@/features/matches/pick-titles";
import { useBrowserTimeZone } from "@/features/matches/use-browser-time-zone";
import { formatInt, formatOzCompact } from "@/shared/utils";

import { answersInOrder, chartScale, historyForRange, historyRanges, initialOutcome, lineColors, marketTimestamp, matchOf, outcomeFill, outcomeInk, paidBack, pickHeading, pickPageColors, scoreOf, spaceLabels, type HistoryRange } from "../market-detail-presentation";
import { openPicksLike, selectPositionsForMarket, usePicks } from "../state/picks-store";
import { PickOrderForm, usePickOrder } from "./pick-order-form";
import { Lit, Swap, lookStyles as k } from "./pick-parts";
import { usePickTrading, type PlacedPick } from "./pick-trading";
import p from "./market-detail.module.css";

/** Only what the answers themselves cannot say. */
const tags: Partial<Record<NonNullable<PickMarket["status"]>, string>> = { voided: "Refunded", unresolved: "Checking", closed: "Closed" };

/**
 * One pick: its card's ticket at full size, in the colours of the match it
 * rides on, with your coins on the stub. Tapping a side, staking and claiming
 * all happen here, so nothing opens over it but the two big moments.
 */
export function MarketDetailScreen({ market }: { market: PickMarket }) {
  const picks = usePicks();
  const { isAuthenticated } = useAuthSession();
  const { openTrade, claim, onPlaced, overlays } = usePickTrading();
  const yours = (id: string) => (isAuthenticated ? selectPositionsForMarket(picks, id) : []);
  const positions = yours(market.id);
  const [chosenId, setChosenId] = useState("");
  const [adding, setAdding] = useState(false);

  const match = matchOf(market);
  const colors = pickPageColors(market, match);
  const answers = answersInOrder(market);
  const chosen = outcomeFor(market, chosenId) ?? initialOutcome(market, positions);
  const open = marketCanBuy(market), settled = market.status === "settled";
  const heading = pickHeading(market);
  // A score already says how it ended.
  const note = open || (settled && scoreOf(market, match)) ? undefined : market.voidReason ?? market.resultNote;

  return (
    <div className={s.page} data-pick-page data-sport={market.sport} style={css({ "--home": colors.home, "--away": colors.away, "--home-kit": colors.homeKit, "--away-kit": colors.awayKit })}>
      <header className={p.hero}>
        <Leave />
        <About market={market} match={match} heading={heading} />
        {heading ? <h1 className={k.lit} aria-label={market.question}><Lit>{heading}</Lit></h1> : <h1 className="sr-only">{market.question}</h1>}
        {note ? <p className={p.note}>{note}</p> : null}
      </header>
      <div className={p.stage}>
        <div className={p.ticket} data-count={answers.length} style={css({ "--n": answers.length, "--at": answers.indexOf(chosen), "--last": chosen === answers.at(-1) ? 1 : 0 })}>
          <div className={p.sides} role="group" aria-label={open ? "Pick a side" : "The answers"}>
            {answers.map((outcome) => (
              <Side key={outcome.id} market={market} outcome={outcome} chosen={open && outcome === chosen} staked={stakedOn(positions, outcome.id)} onChoose={open ? () => { setChosenId(outcome.id); setAdding(false); } : undefined} />
            ))}
          </div>
          <Stub market={market} chosen={chosen} positions={positions} adding={adding} onAdd={() => setAdding(true)} onClaim={claim} onPlaced={(placed) => { setChosenId(chosen.id); setAdding(false); onPlaced(placed); }} />
        </div>
        <Odds market={market} chosen={(settled && outcomeFor(market, market.resolvedOutcomeId ?? "")) || chosen} />
      </div>
      <MorePicks market={market} match={match}>{(other) => <PickCover key={other.id} market={other} about={pickAbout(other)} positions={yours(other.id)} onPick={openTrade} onClaim={claim} />}</MorePicks>
      {overlays}
    </div>
  );
}

const stakedOn = (positions: PickPosition[], outcomeId: string) => positions.filter((position) => position.outcomeId === outcomeId).reduce((sum, { stakeOz }) => sum + stakeOz, 0);

function Leave() {
  const router = useRouter();
  return <button type="button" className={s.back} aria-label="Go back" onClick={() => (window.history.length > 1 ? router.back() : router.push("/picks"))}><Back /></button>;
}

/** Which match it is on and how that stands, as the way to it. */
function About({ market, match, heading }: { market: PickMarket; match?: SportMatch; heading: string | null }) {
  const { text, teams, starts } = pickAbout(market);
  const score = scoreOf(market, match);
  const sides = match && (teams || score) ? ([match.home, match.away] as const) : null;
  const closes = market.type === "future" && marketCanBuy(market) ? market.closesAt : undefined;
  // The line under the title says more than "Checking" does.
  const tag = market.status === "unresolved" && market.resultNote ? null : tags[market.status ?? "upcoming"] ?? (isDemoPick(market) ? "Demo" : null);
  const line = (
    <>
      {sides ? <TeamBadge team={sides[0]} size={28} /> : null}
      {score ? <b>{score[0]} – {score[1]}</b> : text === heading ? null : <span data-named={sides ? true : undefined}>{text}</span>}
      {sides ? <TeamBadge team={sides[1]} size={28} /> : null}
      {market.status === "live" ? <span className={p.live}><i />{liveText(market.liveLabel)}</span> : starts ? <Start at={starts} /> : closes ? <Closes at={closes} /> : null}
      {tag ? <span className={p.tag}>{tag}</span> : null}
    </>
  );
  const named = match && (match.sport === "motorsport" ? match.home.name : `${match.home.name} v ${match.away.name}`);
  return match ? <Link className={p.about} href={`/matches/${match.id}`} aria-label={`${named}${score ? `, ${score.join(" – ")}` : ""}: go to the match`}>{line}<i className={p.go} aria-hidden="true" /></Link> : <p className={p.about}>{line}</p>;
}

const liveText = (label = "Live") => (label === "LIVE" ? "Live" : minuteText(label));
const Start = ({ at }: { at: string }) => <time dateTime={at}>{useStart(at)}</time>;
const Closes = ({ at }: { at: string }) => <span>Closes <time dateTime={at}>{new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: useBrowserTimeZone() }).format(new Date(at))}</time></span>;

/** An answer to back, lit as high as its chance goes. */
function Side({ market, outcome, chosen, staked, onChoose }: { market: PickMarket; outcome: PickOutcome; chosen: boolean; staked: number; onChoose?: () => void }) {
  const fill = outcomeFill(outcome);
  const settled = market.status === "settled", won = settled && market.resolvedOutcomeId === outcome.id;
  const chance = `${outcome.probabilityPercent}%`;
  const mine = staked ? `, ${formatInt(staked)} Oz of yours on it` : "";
  const look = { className: p.side, style: css({ "--fill": fill, "--on": outcomeInk(fill), "--chance": outcome.probabilityPercent / 100 }), "data-held": staked > 0 || undefined };
  const face = (
    <>
      <span className={p.mark}><Mark market={market} outcome={outcome} />{staked ? <em><Oz />{formatInt(staked)}</em> : null}</span>
      <span className={p.name}>{shortLabel(market, outcome)}</span>
      <b>{won ? "Won" : chance}</b>
    </>
  );
  return onChoose
    ? <button type="button" {...look} aria-pressed={chosen} aria-label={`${outcome.label}, ${chance} chance${mine}`} onClick={onChoose}>{face}</button>
    : <div {...look} role="img" aria-label={`${outcome.label}, ${won ? "won" : `${chance} chance`}${mine}`} data-won={won || undefined} data-lost={(settled && !won) || undefined}>{face}</div>;
}

/** How a pick ended for you, in the words its card uses. */
const ends = {
  won: { said: "You won", collect: "Claim" },
  lost: { said: "Not this time", collect: "Result" },
  refunded: { said: "Your coins are back", collect: "Refund" },
};

type StubProps = { market: PickMarket; chosen: PickOutcome; positions: PickPosition[]; adding: boolean; onAdd: () => void; onClaim: (position: PickPosition) => void; onPlaced: (placed: PlacedPick) => void };

/** The stub: your coins on the side above it, and the one thing to do next. Nothing of yours, nothing to do, no stub. */
function Stub({ market, chosen, positions, adding, onAdd, onClaim, onPlaced }: StubProps) {
  const open = marketCanBuy(market);
  const back = (position: PickPosition) => paidBack(market, position);
  const waiting = positions.filter(({ status }) => status === "settleable");
  if (waiting.length || (positions.length && positions.every(positionIsFinal) && !open)) {
    // A result to collect, a winning one first.
    const ready = waiting.find(back) ?? waiting[0];
    const shown = ready ? [ready] : positions;
    const end = market.status === "voided" ? "refunded" : shown.some(back) ? "won" : "lost";
    return (
      <Yours label="Your result" glow={ready && end !== "lost"} steel={end === "lost"}>
        <strong>{ends[end].said}</strong>
        <Swap stake={total(shown, ({ stakeOz }) => stakeOz)} back={total(shown, back)} end={end} />
        {ready ? <button type="button" className={c.play} onClick={() => onClaim(ready)}><Go>{ends[end].collect}</Go></button> : null}
      </Yours>
    );
  }
  const running = positions.filter((position) => !positionIsFinal(position) && (!open || position.outcomeId === chosen.id));
  if (open && (adding || !running.length)) return <Yours label="Your stake" point><Stake key={`${market.id}:${chosen.id}`} market={market} outcome={chosen} onPlaced={onPlaced} /></Yours>;
  if (!running.length) return null;
  return (
    <Yours label="Your pick" point={open}>
      <strong>You’re in</strong>
      <Swap stake={total(running, ({ stakeOz }) => stakeOz)} back={Math.max(...running.map(({ shareCount }) => payoutForShares(shareCount)))} />
      {open ? <button type="button" className={c.play} onClick={onAdd}><Go>Add more</Go></button> : null}
    </Yours>
  );
}

const total = (positions: PickPosition[], of: (position: PickPosition) => number) => positions.reduce((sum, position) => sum + of(position), 0);

const Yours = ({ label, glow, steel, point, children }: { label: string; glow?: boolean; /** Nothing came back, so nothing on it is gold. */ steel?: boolean; /** Points at the side it is about. */ point?: boolean; children: ReactNode }) => (
  <section className={`${s.yours} ${p.stub}`} aria-label={label} data-glow={glow || undefined} data-steel={steel || undefined}><div className={s.yoursInner}>{children}</div>{point ? <i className={p.point} aria-hidden="true" /> : null}</section>
);

function Stake({ market, outcome, onPlaced }: { market: PickMarket; outcome: PickOutcome; onPlaced: (placed: PlacedPick) => void }) {
  return <PickOrderForm outcome={outcome} order={usePickOrder(market, outcome, (success) => onPlaced({ ...success, market, outcome }))} />;
}

/** How the chances have moved, each side in its own colour with its crest at the end of its line. */
function Odds({ market, chosen }: { market: PickMarket; chosen: PickOutcome }) {
  const timeZone = useBrowserTimeZone();
  const all = market.priceHistory ?? [];
  const ranges = historyRanges(all);
  const [asked, setRange] = useState<HistoryRange | null>(null);
  const [at, setAt] = useState<number | null>(null);
  const range = asked ?? ranges[0] ?? "All";
  const answers = answersInOrder(market);
  const history = historyForRange(all, range).filter((point) => answers.every(({ id }) => Number.isFinite(point.percentsByOutcome[id])));
  if (history.length < 2) return null;
  const color = lineColors(market);
  // The ring on the chart follows the first line, so the side you are on comes first.
  const lines = [chosen, ...answers.filter((outcome) => outcome !== chosen)].map((outcome) => ({ id: outcome.id, label: outcome.label, color: color[outcome.id], values: history.map((point) => point.percentsByOutcome[outcome.id]) }));
  const scale = chartScale(lines.flatMap(({ values }) => values));
  const shown = at == null ? history.length - 1 : Math.min(at, history.length - 1);
  const chances = answers.map(({ id }) => history[shown].percentsByOutcome[id]);
  const places = spaceLabels(chances.map((chance) => (100 * (scale.max - chance)) / (scale.max - scale.min)), 17);
  const day = (iso: string) => new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", timeZone }).format(new Date(iso));
  return (
    <Section title="Odds" end={market.volumeOz > 0 ? <span className={p.pot}><b><Oz />{formatOzCompact(market.volumeOz)}</b> in play</span> : null}>
      <div className={p.chart} data-looking={at != null || undefined}>
        <InteractiveLineChart className={p.plot} series={lines} stepped scale={scale} selectedIndex={at} onSelectedIndexChange={setAt} label={`${market.question}: odds over time`} valueText={(_, index) => `${marketTimestamp(history[index]?.at, false, timeZone)}. ${lines.map(({ label, values }) => `${label} ${values[index]} percent`).join(", ")}`} height="100%" />
        <ul className={p.ends} aria-hidden="true">
          {answers.map((outcome, index) => (
            <li key={outcome.id} style={css({ "--line": color[outcome.id], top: `${places[index]}%` })}>
              {hasMarketOutcomeMark(market, outcome) ? <MarketOutcomeMark market={market} outcome={outcome} size={24} /> : <span>{shortLabel(market, outcome)}</span>}
              <b>{chances[index]}%</b>
            </li>
          ))}
        </ul>
      </div>
      <div className={p.axis}>
        <time dateTime={history[0].at}>{day(history[0].at)}</time>
        {at != null && at < history.length - 1 ? <time dateTime={history[shown].at}>{marketTimestamp(history[shown].at, true, timeZone)}</time> : ranges.length > 1 ? <Switch label="How far back" options={ranges.map((id) => ({ id, label: id }))} value={range} onChange={(next) => { setRange(next); setAt(null); }} /> : null}
        <time dateTime={history.at(-1)!.at}>{marketCanBuy(market) ? "Now" : day(history.at(-1)!.at)}</time>
      </div>
    </Section>
  );
}

/** One line of them on a desktop, two by two on a phone. */
const moreShown = 4;

/** What to play next: the rest of this match first, then the nearest picks in its sport. */
function MorePicks({ market, match, children }: { market: PickMarket; match?: SportMatch; children: (market: PickMarket) => ReactNode }) {
  const here = match ? picksFor(match).filter((other) => other.id !== market.id && marketCanBuy(other)) : [];
  const more = [...here, ...openPicksLike(market).filter((other) => !here.includes(other))].slice(0, moreShown);
  return more.length ? <section className={`${s.body} ${p.more}`}><Heading href="/picks">More picks</Heading><div className={pickStyles.line}>{more.map(children)}</div></section> : null;
}
