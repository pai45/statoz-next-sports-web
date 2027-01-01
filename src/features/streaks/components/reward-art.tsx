import type { StreakMilestone } from "../types";

/* A reward as an object, drawn in flat facets like the rest of the art. Each stands on y = 72 of a 72 by 72 page. */

const metals = {
  gold: ["#fff0b8", "#ffc53d", "#c8820f", "#6b430a"],
  platinum: ["#f4fbff", "#a9d8f2", "#5b86b8", "#23395f"],
} as const;

/** An Oz coin lying on others: `count` of them. */
function Coins({ count }: { count: number }) {
  const [shine, gold, side, dark] = metals.gold;
  const pile = count > 2 ? [[14, 60], [42, 60], [14, 51], [42, 51], [28, 47], [28, 38]] : [[28, 60], [28, 51]];
  const top = pile[pile.length - 1];
  return (
    <>
      {pile.map(([x, y]) => (
        <g key={`${x} ${y}`} transform={`translate(${x + 8} ${y})`}>
          <path d="M-20 0v7l8 5h24l8-5V0z" fill={side} stroke={dark} strokeWidth="1.5" strokeLinejoin="round" />
          <path d="M-20 0l8-5h24l8 5-8 5h-24z" fill={gold} stroke={dark} strokeWidth="1.5" strokeLinejoin="round" />
          <path d="M-14 0l5-3h9" fill="none" stroke={shine} strokeWidth="1.8" strokeLinecap="round" />
        </g>
      ))}
      <g transform={`translate(${top[0] + 8} ${top[1] - 25})`}>
        <path d="M-9-20H9L20-9V9L9 20H-9L-20 9V-9z" fill={side} stroke={dark} strokeWidth="1.5" transform="translate(2 1)" />
        <path d="M-9-20H9L20-9V9L9 20H-9L-20 9V-9z" fill={gold} stroke={dark} strokeWidth="1.5" />
        <path d="M-8-15H8l7 7" fill="none" stroke={shine} strokeWidth="2.4" strokeLinecap="round" />
        <path d="M-10 9V-5q0-5 5-5H5q5 0 5 5V9H5V-5H-5V9zM-3-1h6v6h-6z" fill={dark} />
      </g>
    </>
  );
}

function Card({ tier }: { tier: keyof typeof metals }) {
  const [shine, face, side, dark] = metals[tier];
  return (
    <g transform="rotate(-7 36 40)">
      <path d="M17 8h34l8 8v46l-6 6H17l-6-6V14z" fill={side} transform="translate(3 2)" />
      <path d="M17 8h34l8 8v46l-6 6H17l-6-6V14z" fill={face} stroke={dark} strokeWidth="1.5" />
      <path d="M20 13h29l5 5v41l-4 4H20l-4-4V17z" fill={dark} opacity=".86" />
      <path d="M16 38 54 22v14L16 52z" fill={face} opacity=".28" />
      <path d="m35 20 4.7 9.8 10.6 1.4-7.8 7.3 2 10.5-9.5-5.1-9.5 5.1 2-10.5-7.8-7.3 10.6-1.400z" fill={face} stroke={shine} strokeWidth="1.2" strokeLinejoin="round" />
      <path d="M24 57h22" stroke={face} strokeWidth="3" />
    </g>
  );
}

function Pack({ tier }: { tier: keyof typeof metals }) {
  const [shine, face, side, dark] = metals[tier];
  const teeth = "M14 10l3.7-4 3.7 4 3.7-4 3.7 4 3.7-4 3.7 4 3.7-4 3.7 4 3.7-4 3.7 4 3.7-4 3.3 4";
  return (
    <g transform="rotate(5 36 40)">
      <path d={`${teeth}v56H14z`} fill={side} transform="translate(3 2)" />
      <path d={`${teeth}v56H14z`} fill={face} stroke={dark} strokeWidth="1.5" strokeLinejoin="round" />
      <path d="M14 10h44v8H14zM14 58h44v8H14z" fill={side} />
      <path d="M14 18h12l-6 40h-6z" fill={shine} opacity=".5" />
      <path d="M36 24l13 13-13 14-13-14z" fill={dark} />
      <path d="m28.5 43 6-12h4l-6 12zM35 43l6-12h3.600l-6 12z" fill={shine} />
    </g>
  );
}

export function RewardArt({ milestone: { reward } }: { milestone: StreakMilestone }) {
  return (
    <svg viewBox="0 0 72 72" aria-hidden>
      {reward.kind === "coins" ? <Coins count={reward.coins > 500 ? 6 : 2} /> : reward.kind === "card" ? <Card tier={reward.tier} /> : <Pack tier={reward.tier} />}
    </svg>
  );
}
