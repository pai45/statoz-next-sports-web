// The cricket competitions the player pages cover, and which matches belong to each.
const nine = new Set(["India", "Australia", "England", "Pakistan", "South Africa", "New Zealand", "Sri Lanka", "Bangladesh", "West Indies"]);
export const fullMembers = new Set([...nine, "Afghanistan", "Ireland", "Zimbabwe"]);
const intl = m => m.tt === "international";
const event = (names, season) => m => names.includes(m.ev) && (!season || m.season === season);
const worldCup = ["ICC Cricket World Cup", "ICC World Cup", "World Cup"];
const t20WorldCup = ["ICC Men's T20 World Cup", "ICC World Twenty20", "World T20"];
const championsTrophy = ["ICC Champions Trophy"];
/** `form` sets how much play an average needs. `year` scopes count one calendar year. */
export const scopes = {
  test: { form: "test", year: "2026", is: m => intl(m) && m.type === "Test" },
  odi: { form: "odi", year: "2026", is: m => intl(m) && m.type === "ODI" },
  t20i: { form: "t20i", year: "2026", is: m => intl(m) && m.type === "T20" },
  t20wc: { form: "t20", season: "2026", is: event(t20WorldCup, "2025/26") },
  cwc: { form: "odi", season: "2023", is: event(worldCup, "2023/24") },
  ct: { form: "short", season: "2025", is: event(championsTrophy, "2024/25") },
  wtc: { form: "test", season: "2025–27", is: m => intl(m) && m.type === "Test" && m.d >= "2025-06-17" && m.teams.every(t => nine.has(t)) },
  bbl: { form: "t20", event: ["Big Bash League"] },
  psl: { form: "t20", event: ["Pakistan Super League"] },
  sa20: { form: "t20", event: ["SA20"] },
  cpl: { form: "t20", event: ["Caribbean Premier League"] },
  hundred: { form: "t20", event: ["The Hundred Men's Competition"] },
  ilt20: { form: "t20", event: ["International League T20"] },
  bpl: { form: "t20", event: ["Bangladesh Premier League"] },
  smat: { form: "t20", event: ["Syed Mushtaq Ali Trophy"] },
  county: { form: "fc", event: ["County Championship"] },
  blast: { form: "t20", event: ["Vitality Blast Men"] },
  odc: { form: "odi", event: ["One-Day Cup"] },
  shield: { form: "fc", event: ["Sheffield Shield"] },
};
/** ICC tournaments by edition, for the career table. */
export const iccEvents = [["cwc", "World Cup", worldCup], ["t20wc", "T20 World Cup", t20WorldCup], ["ct", "Champions Trophy", championsTrophy]];
/** Leagues whose every season is on file, so a career total is the real one. */
export const wholeLeagues = [["ipl", "IPL", ["Indian Premier League"]], ["psl", "PSL", ["Pakistan Super League"]], ["sa20", "SA20", ["SA20"]], ["hundred", "The Hundred", ["The Hundred Men's Competition"]], ["ilt20", "ILT20", ["International League T20"]], ["cpl", "CPL", ["Caribbean Premier League"]], ["bbl", "Big Bash", ["Big Bash League"]], ["bpl", "BPL", ["Bangladesh Premier League"]]];
/** Balls faced and balls bowled before an average means something. */
export const enough = { test: [250, 300], odi: [150, 180], t20i: [100, 120], t20: [80, 96], short: [80, 90], fc: [300, 400] };
