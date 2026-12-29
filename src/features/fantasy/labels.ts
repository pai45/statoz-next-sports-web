import type { FantasyPlayer, FantasyPosition, PickBlock } from "@/domain/fantasy";
import type { SportMatch } from "@/domain/matches";

export const positionNames: Record<FantasyPosition, [one: string, many: string]> = {
  GK: ["Goalkeeper", "Goalkeepers"],
  DEF: ["Defender", "Defenders"],
  MID: ["Midfielder", "Midfielders"],
  FWD: ["Forward", "Forwards"],
};

/** "M. van de Ven" reads as "van de Ven" on a shirt-sized plate. */
export function plateName(player: FantasyPlayer): string {
  return player.shortName.replace(/^\S\.\s*/, "") || player.name;
}

export function teamOf(player: FantasyPlayer, match: SportMatch) {
  return match[player.side];
}

/** A season in a few words, leading with what the position is judged on. */
export function seasonLine({ position, season }: FantasyPlayer, facts = 3): string {
  const some = (count: number, one: string, many = `${one}s`) => (count ? `${count} ${count === 1 ? one : many}` : "");
  if (!season.games) return "No games yet";
  const best = position === "GK" || position === "DEF"
    ? [some(season.cleanSheets, "clean sheet"), some(season.goals, "goal")]
    : [some(season.goals, "goal"), some(season.assists, "assist")];
  return [...best.filter(Boolean), some(season.games, "game")].slice(0, facts).join(" · ");
}

export function blockReason(block: PickBlock, player: FantasyPlayer, match: SportMatch): string {
  if (block === "team-limit") return `7 from ${teamOf(player, match).shortName} already`;
  if (block === "credits") return "Too many credits";
  return "";
}

export const signed = (points: number) => (points > 0 ? `+${points}` : String(points).replace("-", "−"));
