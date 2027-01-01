"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from "react";

import { InteractiveLineChart } from "@statoz/design-system/web";
import type { SportMatch } from "@/domain/matches";
import { marketCanBuy, outcomeFor, positionMaxPayout, positionIsFinal, stakeLimit, ticketAnswers, ticketRoom, type PickMarket, type PickOutcome, type PickPosition } from "@/domain/predictions";
import { useAuthSession, useRequireAuth } from "@/features/auth";
import { MarketOutcomeMark, hasMarketOutcomeMark } from "@/features/matches/components/market-outcome-mark";
import { Heading } from "@/features/matches/components/feed-parts";
import { kindOf } from "@/features/matches/market-team";
import { TeamBadge } from "@/features/matches/components/team-badge";
import { Go, Oz, coverStyles as c } from "@/features/matches/match-page/covers";
import { Switch } from "@/features/matches/match-page/figures";
import { useKickoff, useStart } from "@/features/matches/match-page/hero";
import { minuteText } from "@/features/matches/match-page/labels";
import { picksFor } from "@/features/matches/match-page/match-picks";
import { Back, Section, css } from "@/features/matches/match-page/parts";
import { Mark, PickCover, pickStyles, shortLabel } from "@/features/matches/match-page/picks";
import s from "@/features/matches/match-page/match-page.module.css";
import { isDemoPick, pickAbout } from "@/features/matches/pick-titles";
import { useBrowserTimeZone, useClockFormat } from "@/features/matches/use-browser-time-zone";
import { useRevealQuizHref } from "@/features/matches/components/card-participation";
import { shortTeamName } from "@/features/matches/short-names";
import { ticketClock } from "@/features/matches/ticket";
import { matchDetailFor } from "@/mocks/matches";
import { publicAsset } from "@/shared/config/base-path";
import { formatInt, formatOzCompact } from "@/shared/utils";

import { answersInOrder, chartScale, historyForRange, historyRanges, initialOutcome, lineColors, marketTimestamp, matchOf, outcomeFill, outcomeInk, paidBack, pickHeading, pickPageColors, scoreOf, spaceLabels, type HistoryRange } from "../market-detail-presentation";
import { openPicksLike, selectPositionsForMarket, usePicks } from "../state/picks-store";
import { AnswerList, ChangeAnswer, SwapSign } from "./more-answers";
import { PickOrderForm, usePickOrder } from "./pick-order-form";
import { Lit, Swap, lookStyles as k } from "./pick-parts";
import { usePickTrading, type PlacedPick } from "./pick-trading";
import { MyBets } from "./my-bets";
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
  const { isAuthenticated, status } = useAuthSession();
  const requireAuth = useRequireAuth();
  const { openTrade, claim, onPlaced, overlays } = usePickTrading();
  const yours = (id: string) => (isAuthenticated ? selectPositionsForMarket(picks, id) : []);
  const positions = yours(market.id);
  const [chosenId, setChosenId] = useState("");
  const [adding, setAdding] = useState(false);
  // With more answers than sides, the fourth side is the one you asked for in the list of the others.
  const [askedId, setAskedId] = useState("");
  const [listed, setListed] = useState<boolean | null>(null);
  const sent = useSyncExternalStore(onHash, () => window.location.hash, () => "") === listHash;
  const sides = useRef<HTMLDivElement>(null), closing = useRef(false);

  const match = matchOf(market);
  const colors = pickPageColors(market, match);
  const { shown, others } = ticketAnswers(market, positions, askedId);
  const answers = market.outcomes.length > ticketRoom ? shown : answersInOrder(market);
  const chosen = outcomeFor(market, chosenId) ?? initialOutcome(market, positions);
  const open = marketCanBuy(market), settled = market.status === "settled";
  const more = others.length > 0 && answers.length < ticketRoom;
  const listing = others.length > 0 && (listed ?? sent);
  const count = answers.length + (more ? 1 : 0), at = listing ? count - 1 : answers.indexOf(chosen);
  const heading = pickHeading(market);
  const openList = () => setListed(true);
  const closeList = () => { closing.current = true; setListed(false); };
  const choose = (outcome: PickOutcome) => {
    setChosenId(outcome.id); setAdding(false);
    if (others.includes(outcome)) setAskedId(outcome.id);
    if (listing) closeList();
  };
  // The list is gone, so the keys go on from the side it was for, and a phone scrolls back up to it.
  useEffect(() => {
    if (listing || !closing.current) return;
    closing.current = false;
    if (window.location.hash === listHash) window.history.replaceState(window.history.state, "", window.location.pathname + window.location.search);
    (sides.current?.querySelector<HTMLElement>('[aria-pressed="true"]') ?? sides.current?.querySelector("button"))?.focus();
  }, [listing]);
  // A score already says how it ended.
  const note = open || (settled && scoreOf(market, match)) ? undefined : market.voidReason ?? market.resultNote;

  return (
    <div className={`${s.page} ${p.arena}`} data-pick-page data-sport={market.sport} style={css({ "--world": `url("${publicAsset(`/assets/backgrounds/hub/${market.sport}-wide.svg`)}")`, "--home": colors.home, "--away": colors.away, "--home-kit": colors.homeKit, "--away-kit": colors.awayKit })}>
      <header className={p.hero}>
        <Leave />
        <About market={market} match={match} heading={heading} />
        {heading ? <h1 className={k.lit} aria-label={market.question}><Lit>{heading}</Lit></h1> : <h1 className="sr-only">{market.question}</h1>}
        {note ? <p className={p.note}>{note}</p> : null}
      </header>
      <div className={p.stage}>
        <div className={p.ticket} data-count={count} style={css({ "--n": count, "--at": at, "--last": at === count - 1 ? 1 : 0 })}>
          <div ref={sides} className={p.sides} role="group" aria-label={open ? "Pick a side" : "The answers"}>
            {answers.map((outcome) => {
              // Pressed again, the side that came from the list opens it.
              const fromList = others.includes(outcome), on = open && outcome === chosen && !listing;
              const press = fromList && listing ? closeList : fromList && on ? openList : () => choose(outcome);
              return <Side key={outcome.id} market={market} outcome={outcome} chosen={on} listing={fromList && (listing || on) ? listing : undefined} swaps={fromList} staked={stakedOn(positions, outcome.id)} onChoose={open ? press : undefined} />;
            })}
            {more ? <MoreSide market={market} others={others} listing={listing} onPress={listing ? closeList : openList} /> : null}
          </div>
          {listing
            ? <Yours label={`More ${kindOf(market)}s`} steel point><AnswerList market={market} others={others} positions={positions} current={more ? undefined : answers.at(-1)} onPick={choose} onClose={closeList} /></Yours>
            : <Stub market={market} chosen={chosen} positions={positions} adding={adding} onAdd={() => setAdding(true)} onChange={others.includes(chosen) ? openList : undefined} onPlaced={(placed) => { choose(chosen); onPlaced(placed); }} />}
        </div>
        <Odds market={market} answers={answers} chosen={(settled && outcomeFor(market, market.resolvedOutcomeId ?? "")) || chosen} />
        {isAuthenticated ? <MyBets market={market} positions={positions} onClaim={claim} /> : status !== "hydrating" ? (
          <Section title="My bets">
            <button className={p.login} type="button" onClick={() => requireAuth({ intent: "see your bets" })}>
              Log in to see and share your bets <i className={p.go} aria-hidden="true" />
            </button>
          </Section>
        ) : null}
      </div>
      <MorePicks market={market} match={match}>{(other) => <PickCover key={other.id} market={other} about={pickAbout(other)} positions={yours(other.id)} onPick={openTrade} onClaim={claim} />}</MorePicks>
      {overlays}
    </div>
  );
}

/** How a card sends you straight to the list. */
const listHash = "#more";
const onHash = (listener: () => void) => {
  window.addEventListener("hashchange", listener);
  return () => window.removeEventListener("hashchange", listener);
};
const stakedOn = (positions: PickPosition[], outcomeId: string) => positions.filter((position) => position.outcomeId === outcomeId).reduce((sum, { stakeOz }) => sum + stakeOz, 0);

function Leave() {
  const router = useRouter();
  return <button type="button" className={s.back} aria-label="Go back" onClick={() => (window.history.length > 1 ? router.back() : router.push("/picks"))}><Back /></button>;
}

/** Which match it is on and how that stands, as the way to it. */
function About({ market, match, heading }: { market: PickMarket; match?: SportMatch; heading: string | null }) {
  const { text, starts } = pickAbout(market);
  const closes = market.type === "future" && marketCanBuy(market) ? market.closesAt : undefined;
  const tag = market.status === "unresolved" && market.resultNote ? null : tags[market.status ?? "upcoming"] ?? (isDemoPick(market) ? "Demo" : null);
  if (match && match.sport !== "motorsport" && market.type !== "future") {
    return <Scoreboard match={match} market={market} tag={tag} />;
  }
  const score = scoreOf(market, match);
  const title = market.type === "match" && !match ? market.contextTitle ?? text : text;
  const line = (
    <>
      {title === heading ? null : <span>{title}</span>}
      {score ? <b>{market.homeLabel} {score[0]} – {score[1]} {market.awayLabel}</b> : null}
      {market.status === "live" ? <span className={p.live}><i />{liveText(market.liveLabel)}</span> : starts ? <Start at={starts} /> : closes ? <Closes at={closes} /> : null}
      {market.status === "live" && market.sport !== "motorsport" && !score ? <span>Score unavailable</span> : null}
      {tag ? <span className={p.tag}>{tag}</span> : null}
    </>
  );
  return match ? <Link className={p.about} href={`/matches/${match.id}`}>{line}<i className={p.go} aria-hidden="true" /></Link> : <p className={p.about}>{line}</p>;
}

function Scoreboard({ match, market, tag }: { match: SportMatch; market: PickMarket; tag: string | null }) {
  const reveal = useRevealQuizHref(match);
  const score = reveal ? null : scoreOf(market, match);
  const kickoff = useKickoff(match);
  const live = match.status === "live";
  const clock = live && match.sport !== "tennis" ? ticketClock(match, matchDetailFor(match).scoreboard).text : "Live";
  const status = live ? (clock === "Live" ? liveText(market.liveLabel) : clock) : match.status === "finished" ? "Final" : kickoff.day;
  const team = (side: "home" | "away") => (
    <span className={s.team} data-side={side}>
      <span className={s.crest}><TeamBadge team={match[side]} size={50} /></span>
      <span>{shortTeamName(match.sport, match[side])}</span>
    </span>
  );
  return (
    <Link className={p.board} href={reveal ?? `/matches/${match.id}`}>
      {tag ? <span className={p.tag}>{tag}</span> : null}
      <span className={`${s.score} ${p.boardScore}`}>
        {team("home")}
        <span className={s.figures}>
          {reveal ? <strong className={p.reveal}>Reveal</strong> : score ? (
            <strong className={p.scoreline} data-long={score.some((value) => value.length > 3) || undefined}>
              {score[0]}<i>–</i>{score[1]}
            </strong>
          ) : match.status === "scheduled" ? <time dateTime={match.kickoff}>{kickoff.time}</time> : null}
          <span className={live ? p.live : p.when}>{live ? <i /> : null}{status}</span>
        </span>
        {team("away")}
      </span>
    </Link>
  );
}

const liveText = (label = "Live") => (label === "LIVE" ? "Live" : minuteText(label));
const Start = ({ at }: { at: string }) => <time dateTime={at}>{useStart(at)}</time>;
const Closes = ({ at }: { at: string }) => <span>Closes <time dateTime={at}>{new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: useBrowserTimeZone() }).format(new Date(at))}</time></span>;

type SideProps = { market: PickMarket; outcome: PickOutcome; chosen: boolean; staked: number; onChoose?: () => void; /** It came from the list of the others. */ swaps?: boolean; /** Whether that list is open, where pressing this opens or closes it. */ listing?: boolean };

/** An answer to back, lit as high as its chance goes. */
function Side({ market, outcome, chosen, staked, onChoose, swaps, listing }: SideProps) {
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
      {swaps ? <span className={p.cue}><SwapSign /></span> : null}
    </>
  );
  return onChoose
    ? <button type="button" {...look} aria-pressed={chosen} aria-expanded={listing} aria-label={`${outcome.label}, ${chance} chance${mine}${listing === false ? `, press again to change ${kindOf(market)}` : ""}`} onClick={onChoose}>{face}</button>
    : <div {...look} role="img" aria-label={`${outcome.label}, ${won ? "won" : `${chance} chance`}${mine}`} data-won={won || undefined} data-lost={(settled && !won) || undefined}>{face}</div>;
}

/** The fourth side while it is nobody's yet: the next three, and how many more there are. */
function MoreSide({ market, others, listing, onPress }: { market: PickMarket; others: PickOutcome[]; listing: boolean; onPress: () => void }) {
  const kind = kindOf(market);
  return (
    <button type="button" className={p.side} style={css({ "--fill": "#4a5d82", "--on": "#fff", "--chance": 0.3 })} aria-expanded={listing} aria-label={`More ${kind}s, ${others.length} to choose from`} onClick={onPress}>
      <span className={p.mark}><span className={p.fan}>{[others[1], others[0], others[2]].map((outcome) => <span key={outcome.id} style={css({ "--fill": outcomeFill(outcome) })}><Mark market={market} outcome={outcome} /></span>)}</span></span>
      <span className={p.name}>More {kind}s</span>
      <b>+{others.length}</b>
    </button>
  );
}

/** How a pick ended for you, in the words its card uses. */
const ends = { won: "You won", lost: "Not this time", refunded: "Refunded" };

type StubProps = { market: PickMarket; chosen: PickOutcome; positions: PickPosition[]; adding: boolean; onAdd: () => void; /** To another answer of the many there are. */ onChange?: () => void; onPlaced: (placed: PlacedPick) => void };

/** The stub: your coins on the side above it, and the one thing to do next. Nothing of yours, nothing to do, no stub. */
function Stub({ market, chosen, positions, adding, onAdd, onChange, onPlaced }: StubProps) {
  const open = marketCanBuy(market);
  const back = (position: PickPosition) => paidBack(market, position);
  const waiting = positions.filter(({ status }) => status === "settleable");
  if (waiting.length || (positions.length && positions.every(positionIsFinal) && !open)) {
    const end = market.status === "voided" ? "refunded" : positions.some(back) ? "won" : "lost";
    return (
      <Yours label="Your result" glow={waiting.length > 0 && end !== "lost"} steel={end === "lost"}>
        <strong>{ends[end]}</strong>
        <Swap stake={total(positions, ({ stakeOz }) => stakeOz)} back={total(positions, back)} end={end} />
      </Yours>
    );
  }
  const running = positions.filter((position) => !positionIsFinal(position) && (!open || position.outcomeId === chosen.id));
  const change = onChange ? <ChangeAnswer market={market} onPress={onChange} /> : null;
  if (open && (adding || !running.length)) return <Yours label="Your stake" point><Stake key={`${market.id}:${chosen.id}`} market={market} outcome={chosen} change={change} onPlaced={onPlaced} /></Yours>;
  if (!running.length) return null;
  // Bets on the same side pay together. Opposing sides cannot both win.
  const returns = market.outcomes.map(({ id }) => total(running.filter((bet) => bet.outcomeId === id), positionMaxPayout));
  return (
    <Yours label="Your pick" held point={open}>
      <strong>You’re in</strong>
      <Swap stake={total(running, ({ stakeOz }) => stakeOz)} back={Math.max(...returns)} />
      {change}
      {open && stakeLimit(market, chosen, positions) ? <button type="button" className={c.play} onClick={onAdd}><Go>Add more</Go></button> : null}
    </Yours>
  );
}

const total = (positions: PickPosition[], of: (position: PickPosition) => number) => positions.reduce((sum, position) => sum + of(position), 0);

const Yours = ({ label, glow, steel, held, point, children }: { label: string; glow?: boolean; /** Nothing came back, so nothing on it is gold. */ steel?: boolean; held?: boolean; /** Points at the side it is about. */ point?: boolean; children: ReactNode }) => (
  <section className={`${s.yours} ${p.stub}`} aria-label={label} data-glow={glow || undefined} data-steel={steel || undefined} data-held={held || undefined}>
    <div className={s.yoursInner}>{children}</div>
    {point ? <i className={p.point} aria-hidden="true" /> : null}
  </section>
);

function Stake({ market, outcome, change, onPlaced }: { market: PickMarket; outcome: PickOutcome; change: ReactNode; onPlaced: (placed: PlacedPick) => void }) {
  return <PickOrderForm outcome={outcome} change={change} order={usePickOrder(market, outcome, (success) => onPlaced({ ...success, market, outcome }))} />;
}

/** How the chances have moved, each side in its own colour with its crest at the end of its line. */
function Odds({ market, answers, chosen }: { market: PickMarket; /** The sides of the ticket, each with its line. */ answers: PickOutcome[]; chosen: PickOutcome }) {
  const timeZone = useBrowserTimeZone(), clock = useClockFormat();
  const all = market.priceHistory ?? [];
  const ranges = historyRanges(all);
  const [asked, setRange] = useState<HistoryRange | null>(null);
  const [at, setAt] = useState<number | null>(null);
  const range = asked ?? ranges[0] ?? "All";
  const history = historyForRange(all, range).filter((point) => answers.every(({ id }) => Number.isFinite(point.percentsByOutcome[id])));
  if (history.length < 2) return null;
  const color = lineColors(market, answers);
  // The ring on the chart follows the first line, so the side you are on comes first.
  const lines = [chosen, ...answers.filter((outcome) => outcome !== chosen)].map((outcome) => ({
    id: outcome.id,
    label: outcome.label,
    color: color[outcome.id],
    fill: outcome === chosen,
    values: history.map((point) => point.percentsByOutcome[outcome.id]),
  }));
  const scale = chartScale(lines.flatMap(({ values }) => values));
  const shown = at == null ? history.length - 1 : Math.min(at, history.length - 1);
  const lookingBack = shown < history.length - 1;
  const markers = lines.slice(1).map((line) => ({
    label: line.label, color: line.color, index: shown, value: line.values[shown],
  }));
  const chances = answers.map(({ id }) => history[shown].percentsByOutcome[id]);
  const span = scale.max - scale.min;
  const top = (value: number) => 100 * (scale.max - value) / span;
  const places = spaceLabels(chances.map(top), 22);
  // About five labelled guides, always on whole percentage points.
  const step = Math.max(5, Math.ceil(span / 25) * 5);
  const ticks: number[] = [];
  for (let tick = Math.ceil(scale.min / step) * step; tick <= scale.max; tick += step) ticks.push(tick);
  const day = (iso: string) => new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", timeZone }).format(new Date(iso));
  return (
    <Section title="Odds" end={market.volumeOz > 0 ? <span className={p.pot}><b><Oz />{formatOzCompact(market.volumeOz)}</b> in play</span> : null}>
      <div className={p.chart} data-looking={lookingBack || undefined}>
        <div className={p.traces} style={css({ "--intervals": history.length - 1 })}>
          <div className={p.guides} aria-hidden="true">
            {ticks.map((tick) => <span key={tick} style={{ top: `${top(tick)}%` }}>{tick}%</span>)}
          </div>
          <InteractiveLineChart
            className={p.plot}
            series={lines}
            markers={markers}
            stepped
            scale={scale}
            selectedIndex={at}
            onSelectedIndexChange={setAt}
            label={`${market.question}: odds over time`}
            valueText={(_, index) => `${marketTimestamp(history[index]?.at, false, timeZone, clock)}. ${lines.map(({ label, values }) => `${label} ${values[index]} percent`).join(", ")}`}
            height="100%"
          />
        </div>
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
        {lookingBack ? (
          <button className={p.reset} type="button" onClick={() => setAt(null)} aria-label={`${marketTimestamp(history[shown].at, true, timeZone, clock)}, return to latest odds`}>
            <time dateTime={history[shown].at}>{marketTimestamp(history[shown].at, true, timeZone, clock)}</time>
            <span aria-hidden="true">×</span>
          </button>
        ) : ranges.length > 1 ? (
          <Switch label="How far back" options={ranges.map((id) => ({ id, label: id }))} value={range} onChange={(next) => { setRange(next); setAt(null); }} />
        ) : null}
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
