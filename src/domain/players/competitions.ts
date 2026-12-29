import type { Sport } from "@/domain/sports";

export const competitionNames: Record<string, string> = {
  epl: "Premier League", laliga: "La Liga", nba: "NBA", wnba: "WNBA", ipl: "IPL",
  ilt20: "ILT20", t20i: "T20I", f1: "Formula 1", mls: "MLS", fifa: "World Cup", atp: "ATP",
  bundesliga: "Bundesliga", seriea: "Serie A", ligue1: "Ligue 1", superlig: "Süper Lig",
  saudi: "Saudi Pro League", primeira: "Primeira Liga", brasileirao: "Brasileirão", intl: "International",
  test: "Test", odi: "ODI", rankings: "ICC rankings", t20wc: "T20 World Cup", cwc: "World Cup", ct: "Champions Trophy", wtc: "Test Championship",
  psl: "PSL", bbl: "Big Bash", sa20: "SA20", cpl: "CPL", hundred: "The Hundred", bpl: "BPL",
  smat: "Syed Mushtaq Ali", shield: "Sheffield Shield", county: "County Championship", blast: "T20 Blast", odc: "One-Day Cup",
};

/** Which sport a competition belongs to, for a link that names only the competition. */
const leagueSports: Partial<Record<Sport, string[]>> = {
  football: ["epl", "laliga", "mls", "fifa", "bundesliga", "seriea", "ligue1", "superlig", "saudi", "primeira", "brasileirao"], basketball: ["nba", "wnba"], motorsport: ["f1"], tennis: ["atp"],
};
export const sportOfLeague = (league: string): Sport | undefined => cricketScopes.includes(league) || league === "rankings" ? "cricket" : (Object.keys(leagueSports) as Sport[]).find(sport => leagueSports[sport]!.includes(league));

/** Cricket is several games in one, so its lists are split the way fans follow it. */
export const cricketGroups: { name: string; scopes: string[] }[] = [
  { name: "International", scopes: ["test", "odi", "t20i"] },
  { name: "ICC", scopes: ["rankings", "t20wc", "cwc", "ct", "wtc"] },
  { name: "Leagues", scopes: ["ipl", "psl", "bbl", "sa20", "cpl", "hundred", "ilt20", "bpl"] },
  { name: "Domestic", scopes: ["smat", "shield", "county", "blast", "odc"] },
];
export const cricketScopes = cricketGroups.flatMap(group => group.scopes).filter(key => key !== "rankings");
/** The formats with a career total as well as a season. */
export const careerScopes = cricketGroups[0].scopes;
/** Played over days, where averages and hundreds matter more than strike rates. */
export const longForm = new Set(["test", "wtc", "shield", "county"]);

/** Each country's limited-overs shirt and trim, for a cricketer without a portrait. */
export const nationalKits: Record<string, [string, string]> = {
  Australia: ["f2b705", "0b5d3b"], England: ["1b3a8c", "e23b3b"], Afghanistan: ["1f4fa8", "c8102e"], India: ["1560bd", "ff8a1f"], "South Africa": ["0b6b46", "f7c600"], "Sri Lanka": ["1a3a8f", "f7c600"],
  "West Indies": ["7a1033", "f7c600"], Zimbabwe: ["c8202f", "f7c600"], Bangladesh: ["0a6b4a", "e0313a"], Pakistan: ["0c5a37", "9fd356"], "New Zealand": ["16181d", "c9ced6"], Ireland: ["1f8a55", "1b3a8c"],
  "United States of America": ["20325f", "c8202f"], Namibia: ["1c3f94", "f7c600"], Netherlands: ["f06a1d", "20325f"], "United Arab Emirates": ["b3202c", "d9dde3"], Scotland: ["4b2a7b", "7fc3f0"], Nepal: ["1d4fa3", "c8202f"], Italy: ["1f5fbf", "ffffff"],
  Oman: ["b3202c", "1f8a55"], Canada: ["c8202f", "ffffff"], "Papua New Guinea": ["16181d", "c8202f"],
};
