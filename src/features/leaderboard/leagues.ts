import type { Sport } from "@/domain/sports";

/** A league with a board of its own. The title in lights sets it in capitals itself. */
export type LeaderboardLeague = { id: string; label: string };

export const leaderboardLeagues: Record<Sport, LeaderboardLeague[]> = {
  football: [
    { id: "epl", label: "Premier League" },
    { id: "laliga", label: "LaLiga" },
    { id: "serie-a", label: "Serie A" },
    { id: "bundesliga", label: "Bundesliga" },
  ],
  cricket: [
    { id: "ipl", label: "IPL" },
    { id: "t20i", label: "T20I" },
    { id: "bbl", label: "Big Bash" },
  ],
  basketball: [
    { id: "nba", label: "NBA" },
    { id: "euroleague", label: "EuroLeague" },
    { id: "wnba", label: "WNBA" },
  ],
  motorsport: [
    { id: "f1", label: "Formula 1" },
    { id: "f2", label: "Formula 2" },
    { id: "nascar", label: "NASCAR" },
    { id: "indy", label: "IndyCar" },
  ],
  tennis: [
    { id: "atp", label: "ATP" },
    { id: "wta", label: "WTA" },
  ],
};
