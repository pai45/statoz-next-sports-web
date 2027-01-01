import type { TeamSeed } from "@/features/leaderboard/types";

/**
 * The tournament board's TEAMS field: sixteen national sides with the points
 * and movements the app ships. Their colours are the real national identity
 * colours, which is why they are hex literals rather than palette tokens — a
 * crest is the team's colour, not the product's.
 *
 * Argentina is flagged as the side the player backs, exactly as the app ships
 * it. A team board ranks teams rather than players, so unlike the players
 * board there is no live standing to put in its place.
 */
export const nationalTeams: TeamSeed[] = [
  {
    team: { id: "fra", name: "France", shortName: "FRA", color: "#1b4fd7", secondaryColor: "#ffffff" },
    score: 1877,
    movement: 2,
  },
  {
    team: { id: "esp", name: "Spain", shortName: "ESP", color: "#d71920", secondaryColor: "#ffc400" },
    score: 1876,
    movement: -1,
  },
  {
    team: { id: "arg", name: "Argentina", shortName: "ARG", color: "#74acdf", secondaryColor: "#ffffff", badgeTextColor: "#0b1a33" },
    score: 1875,
    movement: -1,
    isBacked: true,
  },
  {
    team: { id: "eng", name: "England", shortName: "ENG", color: "#f5f5f5", secondaryColor: "#cf142b", badgeTextColor: "#14213d" },
    score: 1813,
    movement: 0,
  },
  {
    team: { id: "por", name: "Portugal", shortName: "POR", color: "#006600", secondaryColor: "#ff3b3b" },
    score: 1764,
    movement: 1,
  },
  {
    team: { id: "bra", name: "Brazil", shortName: "BRA", color: "#ffdf00", secondaryColor: "#009c3b", badgeTextColor: "#00431a" },
    score: 1761,
    movement: -1,
  },
  {
    team: { id: "ned", name: "Netherlands", shortName: "NED", color: "#ff7f00", secondaryColor: "#ffffff", badgeTextColor: "#1a1208" },
    score: 1756,
    movement: 0,
  },
  {
    team: { id: "mar", name: "Morocco", shortName: "MAR", color: "#c1272d", secondaryColor: "#0a7a4b" },
    score: 1738,
    movement: 1,
  },
  {
    team: { id: "bel", name: "Belgium", shortName: "BEL", color: "#fdda24", secondaryColor: "#e0202f", badgeTextColor: "#1a1208" },
    score: 1735,
    movement: 0,
  },
  {
    team: { id: "ger", name: "Germany", shortName: "GER", color: "#111111", secondaryColor: "#ffce00" },
    score: 1730,
    movement: 0,
  },
  {
    team: { id: "cro", name: "Croatia", shortName: "CRO", color: "#e31b23", secondaryColor: "#ffffff" },
    score: 1717,
    movement: 1,
  },
  {
    team: { id: "mex", name: "Mexico", shortName: "MEX", color: "#006847", secondaryColor: "#ffffff" },
    score: 1706,
    movement: 1,
  },
  {
    team: {
      id: "usa",
      name: "United States",
      shortName: "USA",
      color: "#3c3b6e", secondaryColor: "#e0314a",
    },
    score: 1698,
    movement: 2,
  },
  {
    team: { id: "uru", name: "Uruguay", shortName: "URU", color: "#7bb9e8", secondaryColor: "#ffffff", badgeTextColor: "#0b1a33" },
    score: 1687,
    movement: -1,
  },
  {
    team: { id: "col", name: "Colombia", shortName: "COL", color: "#ffd100", secondaryColor: "#1746a2", badgeTextColor: "#10224d" },
    score: 1684,
    movement: 1,
  },
  {
    team: { id: "jpn", name: "Japan", shortName: "JPN", color: "#0033a0", secondaryColor: "#ffffff" },
    score: 1672,
    movement: 0,
  },
];
