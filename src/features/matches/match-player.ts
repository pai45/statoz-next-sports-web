import type { MatchPlayerDossier } from "@/domain/matches";
import type { Sport } from "@/domain/sports";

/* One player in one match: what the feed says, in the words and the order of a fan. */

export type PlayerFigure = { label: string; value: string };

const words: Record<string, string> = {
  "TOTAL GOALS": "Goals", "GOAL ASSISTS": "Assists", "TOTAL SHOTS": "Shots", "SHOTS ON TARGET": "On target", "EXPECTED GOALS (XG)": "Expected goals", "XG ON TARGET": "xG on target",
  "FOULS COMMITTED": "Fouls", "FOULS SUFFERED": "Fouls won", "GOALS CONCEDED": "Conceded", "RUNS CONCEDED": "Conceded", DISMISSAL: "How out",
  "SETS IN THIS MATCH": "Sets won", "2026 SINGLES W-L": "Won and lost in 2026", "2026 TITLES": "Titles in 2026", "2026 PRIZE MONEY": "Prize money in 2026",
};
const wordOf = (label: string) => words[label] ?? label[0] + label.slice(1).toLowerCase();
/** Always zero in the feed, or not a figure. */
const silent = new Set(["SHOTS FACED", "SUB INS"]);

/** What counts most, first. The three that are there are shown large. */
const order: Record<"keeper" | "football" | "cricket" | "tennis", string[]> = {
  keeper: ["SAVES", "GOALS CONCEDED", "TOUCHES"],
  football: ["TOTAL GOALS", "GOAL ASSISTS", "TOUCHES", "TOTAL SHOTS", "FOULS SUFFERED"],
  cricket: ["RUNS", "WICKETS", "BALLS", "STRIKE RATE", "ECONOMY", "RUNS CONCEDED"],
  tennis: ["SETS IN THIS MATCH", "2026 TITLES", "2026 SINGLES W-L"],
};

/** The three figures of the match, and the others worth a line. Nothing is said of what did not happen. */
export function playerFigures(sport: Sport, player: Pick<MatchPlayerDossier, "role" | "stats">): { top: PlayerFigure[]; rest: PlayerFigure[] } {
  const keeper = /goalkeeper/i.test(player.role), has = new Map(player.stats.map(({ label, value }) => [label, value]));
  const first = order[sport === "football" ? (keeper ? "keeper" : "football") : sport === "cricket" ? "cricket" : "tennis"];
  // A duck and a clean sheet are news; a striker's own goals are not.
  const counts = (label: string) => has.has(label) && !silent.has(label) && (Number(has.get(label)) !== 0 || ["RUNS", "WICKETS", "BALLS"].includes(label) || (keeper && first.includes(label)));
  const top = first.filter(counts).slice(0, 3);
  // Who conceded is the keeper's figure: the feed repeats it for everybody on the pitch.
  const rest = player.stats.map(({ label }) => label).filter((label) => counts(label) && !top.includes(label) && (keeper || label !== "GOALS CONCEDED"));
  const figure = (label: string): PlayerFigure => ({ label: wordOf(label), value: label === "DISMISSAL" ? has.get(label)!.replace(/^(not|retired|run|hit)\b/, (word) => word[0].toUpperCase() + word.slice(1)) : has.get(label)! });
  return { top: top.map(figure), rest: rest.map(figure) };
}

/** One ball: what it says on its bead, and whether it was a boundary, a wicket, a run, an extra or nothing. */
export type Ball = { marker: string; says: string; kind: "four" | "six" | "wicket" | "run" | "extra" | "dot"; text: string };
export type Spell = { title: "Batting" | "Bowling"; overs: { over: number; balls: Ball[] }[] };

/** The balls a cricketer faced and the ones they bowled, over by over. */
export function ballsOf(player: Pick<MatchPlayerDossier, "name" | "shortName" | "inningsTape">): Spell[] {
  const spells: Record<Spell["title"], Spell> = { Batting: { title: "Batting", overs: [] }, Bowling: { title: "Bowling", overs: [] } };
  for (const { marker, text } of player.inningsTape ?? []) {
    const [, bowler, batter, outcome] = /^(.+?) to (.+?), (.+)$/.exec(text) ?? [];
    if (!bowler) continue;
    const names = (who: string) => who === player.shortName || player.name.endsWith(who) || player.name === who;
    const spell = spells[names(batter) && !names(bowler) ? "Batting" : "Bowling"], over = Math.floor(Number(marker)) + 1;
    if (spell.overs.at(-1)?.over !== over) spell.overs.push({ over, balls: [] });
    const count = /^\d+/.exec(outcome)?.[0] ?? "";
    const [says, kind]: [string, Ball["kind"]] = /OUT/.test(outcome) ? ["W", "wicket"] : /^SIX/.test(outcome) ? ["6", "six"] : /^FOUR/.test(outcome) ? ["4", "four"] : /wide/.test(outcome) ? [`${count === "1" ? "" : count}wd`, "extra"] : /no ball/.test(outcome) ? ["nb", "extra"] : /bye/.test(outcome) ? [`${count}${/leg/.test(outcome) ? "lb" : "b"}`, "extra"] : count ? [count, "run"] : ["", "dot"];
    spell.overs.at(-1)!.balls.push({ marker, says, kind, text });
  }
  return Object.values(spells).filter(({ overs }) => overs.length);
}
