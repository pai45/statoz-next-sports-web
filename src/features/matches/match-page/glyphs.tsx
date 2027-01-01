import type { ReactNode } from "react";

type Glyph = "trophy" | "ball" | "card" | "clock" | "flag" | "target" | "whistle" | "shield" | "level" | "hoop" | "gap" | "toss" | "six" | "bat" | "bolt" | "stumps" | "pole" | "retired" | "timer";

const paths: Record<Glyph, ReactNode> = {
  trophy: <path d="M8 4h8v5a4 4 0 0 1-8 0ZM8 5.5H4.5c0 3 1.2 4.7 3.8 5M16 5.5h3.5c0 3-1.2 4.7-3.8 5M12 13v4M8.5 20h7M10 17h4" />,
  ball: <><circle cx="12" cy="12" r="8" /><path d="m12 8.6 3.2 2.3-1.2 3.8h-4l-1.2-3.8ZM12 8.6V4M15.2 10.9l4.4-1.3M14 14.7l2.7 3.7M10 14.7l-2.7 3.7M8.8 10.9 4.4 9.6" /></>,
  card: <path d="M8.5 4.5h8a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1h-8a1 1 0 0 1-1-1v-13a1 1 0 0 1 1-1Z" fill="currentColor" transform="rotate(10 12 12)" />,
  clock: <><circle cx="12" cy="13" r="7" /><path d="M12 9.5V13l2.5 1.8M10 3.5h4M12 3.5V6" /></>,
  flag: <path d="M7 20.5V4l10.5 4L7 12M4 20.5h7" />,
  target: <><circle cx="12" cy="12" r="7.5" /><circle cx="12" cy="12" r="3" /><path d="M12 2.5v4M12 17.5v4M2.5 12h4M17.5 12h4" /></>,
  whistle: <><path d="M10.5 9H21v3.5h-5.2A5.7 5.7 0 1 1 10.5 9Z" /><circle cx="10.5" cy="14.5" r="1.6" /><path d="M12 5.5V3M8 6 6.7 4M16 6l1.3-2" /></>,
  shield: <path d="M12 3.5 5 6v5.5c0 4.3 2.9 7.3 7 9 4.1-1.7 7-4.7 7-9V6ZM8.8 12l2.2 2.2 4.2-4.4" />,
  level: <path d="M5 9h14M5 15h14" />,
  hoop: <><circle cx="12" cy="12" r="8" /><path d="M4 12h16M12 4v16M6.4 6.3c3.6 3.2 3.6 8.2 0 11.4M17.6 6.3c-3.6 3.2-3.6 8.2 0 11.4" /></>,
  gap: <path d="M4.5 5.5v13M19.5 5.5v13M8 12h8M10.3 9.5 7.8 12l2.5 2.5M13.7 9.5l2.5 2.5-2.5 2.5" />,
  toss: <><circle cx="12" cy="12" r="7.5" /><path d="m12 8 1.2 2.6 2.8.3-2.1 1.9.6 2.8L12 14.2l-2.5 1.4.6-2.8L8 10.9l2.8-.3Z" /></>,
  six: <><circle cx="6.5" cy="17.5" r="2.6" /><path d="M8.6 14.6C10.4 8.6 14 5.6 19.5 5.5M15.8 3l3.7 2.5-2.6 3.6M4 21.5h16" /></>,
  bat: <path d="M19.8 4.2 16 8M13.4 6.6l4 4-7.6 7.6a2.8 2.8 0 0 1-4 0 2.8 2.8 0 0 1 0-4ZM18.7 18.7h.1" />,
  bolt: <path d="M13.2 3.2 5.8 13.4h5l-.9 7.4 7.9-10.6h-5.2Z" />,
  stumps: <path d="M7 8.5v12M12 8.5v12M17 8.5v12M6 5.8h5.2M12.8 5.8H18M5 20.5h14" />,
  pole: <><path d="M6 21V4h12v9H6M10 4v9M14 4v9M6 8.5h12" /><path d="M6 4h4v4.5H6ZM14 4h4v4.5h-4ZM10 8.5h4V13h-4Z" fill="currentColor" stroke="none" /></>,
  retired: <path d="M8.3 4h7.4L20 8.3v7.4L15.7 20H8.3L4 15.7V8.3ZM9.2 9.2l5.6 5.6M14.8 9.2l-5.6 5.6" />,
  timer: <><circle cx="12" cy="13.5" r="6.8" /><path d="M12 13.5 15 10M10 3.5h4M12 3.5v3.2M17.6 6.6l1.5 1.5" /></>,
};

/** Which picture stands for a question. The first rule that fits wins. */
const rules: Array<[RegExp, Glyph]> = [
  [/^basketball\.main\.q2/, "hoop"], [/^basketball\.main\.q3/, "gap"],
  [/^cricket\.main\.q1/, "toss"], [/^cricket\.main\.q2/, "six"], [/^cricket\.main\.q4/, "bat"],
  [/^cricket\.events\.q1/, "bolt"], [/^cricket\.events\.q2/, "stumps"], [/^cricket\.events\.q3/, "clock"],
  [/pole_wins/, "pole"], [/retirements/, "retired"], [/winning_gap/, "timer"], [/^tennis\.main\.q2/, "clock"], [/^tennis\.main\.q3/, "gap"], [/^(basketball|cricket|motorsport|tennis)\./, "trophy"],
  [/^q3$|card/, "card"], [/corner/, "flag"], [/window|before_30|halftime/, "clock"], [/clean_sheet/, "shield"], [/foul/, "whistle"],
  [/shots|possession/, "target"], [/draw/, "level"], [/^q1$|result|wins_match|first_scorer_wins/, "trophy"], [/./, "ball"],
];

export function AskGlyph({ name }: { name: string }) {
  const glyph = rules.find(([rule]) => rule.test(name))![1];
  return <svg viewBox="0 0 24 24" data-glyph={glyph} aria-hidden="true">{paths[glyph]}</svg>;
}
