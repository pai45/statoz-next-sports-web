import type { PickCrest, PickMarket, PickOutcome } from "@/domain/predictions";
import { teamPaletteRegistry } from "@/mocks/identity/team-palettes.generated";

/**
 * Who can win the three season titles: everybody who plays for them. The
 * chances are user-approved samples, never a live odds feed: whole percentages,
 * the likeliest first, 100 in all.
 */

/** The most coins one answer can pay one player, so that a long shot cannot empty the bank. */
export const titlePickLimitOz = 10_000;

/** An id, a name, a chance. Colours only where the app's own team palettes have none. */
type Entry = [id: string, name: string, chance: number, code?: string, color?: string, secondaryColor?: string];

/** How each has moved this week: the front runners a little, as much up as down. */
const moves = [2, -2, 1, -1];

/** Dark letters on a pale crest. */
const inkOn = (color: string) => {
  const [r, g, b] = [1, 3, 5].map((at) => parseInt(color.slice(at, at + 2), 16));
  return r * 0.299 + g * 0.587 + b * 0.114 > 165 ? "#081019" : "#ffffff";
};

function crestOf(sport: PickMarket["sport"], [, name, , code = "", color = "", secondaryColor = ""]: Entry): PickCrest {
  const kit = color ? undefined : teamPaletteRegistry.find((team) => team.sport === sport && team.name === name);
  return kit
    ? { code: kit.abbreviation, color: kit.primaryColor, secondaryColor: kit.secondaryColor, textColor: kit.textColor }
    : { code, color, secondaryColor, textColor: inkOn(color) };
}

/** The front three stay as they are in the catalogue, where bets are already saved on them. Each of the rest brings its own crest. */
const teams = (sport: PickMarket["sport"], front: PickOutcome[], rest: Entry[]): PickOutcome[] => [
  ...front,
  ...rest.map((entry) => {
    const [id, label, probabilityPercent] = entry, crest = crestOf(sport, entry);
    // A black kit would be a hole in the ticket, so there its other colour lights it.
    return { id, label, probabilityPercent, color: /^#0{6}$/.test(crest.color) ? crest.secondaryColor : crest.color, crest };
  }),
].map((outcome, index) => ({ ...outcome, delta: moves[index] ?? 0 }));

/** All 30 teams. */
export const nbaTitle = teams("basketball", [
  { id: "bos", label: "Boston Celtics", probabilityPercent: 18, color: "#007a33" },
  { id: "okc", label: "Oklahoma City Thunder", probabilityPercent: 16, color: "#007ac1" },
  { id: "lal", label: "Los Angeles Lakers", probabilityPercent: 11, color: "#fdb927" },
], [
  ["den", "Denver Nuggets", 8],
  ["nyk", "New York Knicks", 6],
  ["cle", "Cleveland Cavaliers", 5],
  ["gsw", "Golden State Warriors", 4],
  ["sas", "San Antonio Spurs", 4],
  ["hou", "Houston Rockets", 3],
  ["min", "Minnesota Timberwolves", 3],
  ["dal", "Dallas Mavericks", 2],
  ["orl", "Orlando Magic", 2],
  ["atl", "Atlanta Hawks", 1],
  ["bkn", "Brooklyn Nets", 1],
  ["cha", "Charlotte Hornets", 1],
  ["chi", "Chicago Bulls", 1],
  ["det", "Detroit Pistons", 1],
  ["ind", "Indiana Pacers", 1],
  ["lac", "LA Clippers", 1, "LAC", "#c8102e", "#1d428a"],
  ["mem", "Memphis Grizzlies", 1],
  ["mia", "Miami Heat", 1],
  ["mil", "Milwaukee Bucks", 1],
  ["nop", "New Orleans Pelicans", 1],
  ["phi", "Philadelphia 76ers", 1],
  ["phx", "Phoenix Suns", 1],
  ["por", "Portland Trail Blazers", 1],
  ["sac", "Sacramento Kings", 1],
  ["tor", "Toronto Raptors", 1],
  ["uta", "Utah Jazz", 1],
  ["was", "Washington Wizards", 1],
]);

/** The 36 clubs of the 2026/27 league phase (ESPN). */
export const uclTitle = teams("football", [
  { id: "rma", label: "Real Madrid", probabilityPercent: 13, color: "#febe10" },
  { id: "mci", label: "Manchester City", probabilityPercent: 12, color: "#6cabdd" },
  { id: "bay", label: "Bayern Munich", probabilityPercent: 10, color: "#dc052d" },
], [
  ["ars", "Arsenal", 8],
  ["psg", "Paris Saint-Germain", 7, "PSG", "#011f68", "#ffffff"],
  ["bar", "Barcelona", 6],
  ["liv", "Liverpool", 5],
  ["int", "Inter Milan", 4, "INT", "#00239c", "#ffffff"],
  ["atm", "Atlético Madrid", 3],
  ["bvb", "Borussia Dortmund", 3, "BVB", "#fde100", "#111111"],
  ["mun", "Manchester United", 3],
  ["nap", "Napoli", 2],
  ["avl", "Aston Villa", 1],
  ["bet", "Real Betis", 1],
  ["vil", "Villarreal", 1],
  ["rbl", "RB Leipzig", 1, "RBL", "#dd0741", "#001f47"],
  ["vfb", "VfB Stuttgart", 1, "VFB", "#e32219", "#ffffff"],
  ["rom", "Roma", 1, "ROM", "#990a2c", "#f5f3e5"],
  ["com", "Como", 1, "COM", "#004f9e", "#ffffff"],
  ["lil", "Lille", 1, "LIL", "#d71920", "#20325f"],
  ["len", "Lens", 1, "RCL", "#e30613", "#fff200"],
  ["scp", "Sporting CP", 1, "SCP", "#008127", "#ffffff"],
  ["fcp", "FC Porto", 1, "FCP", "#0000dd", "#ffa000"],
  ["psv", "PSV Eindhoven", 1, "PSV", "#ef2f24", "#000000"],
  ["fey", "Feyenoord", 1, "FEY", "#ef2f24", "#000000"],
  ["bru", "Club Brugge", 1, "BRU", "#0081ff", "#ffffff"],
  ["gal", "Galatasaray", 1, "GAL", "#aa0031", "#ffffff"],
  ["fen", "Fenerbahçe", 1, "FEN", "#ffff00", "#ffffff"],
  ["shk", "Shakhtar Donetsk", 1, "SHK", "#ff5900", "#1a1a1a"],
  ["sla", "Slavia Prague", 1, "SLP", "#dc1f26", "#81c0ff"],
  ["bod", "Bodø/Glimt", 1, "BOD", "#fcee33", "#ffffff"],
  ["aek", "AEK Athens", 1, "AEK", "#ffff00", "#000000"],
  ["vik", "Viking", 1, "VIK", "#000080", "#ffffff"],
  ["las", "LASK", 1, "LAS", "#ffffff", "#000000"],
  ["slb", "Slovan Bratislava", 1, "SLB", "#81c0ff", "#1a1a1a"],
  ["sab", "Sabah", 1, "SAB", "#000000", "#ff1493"],
]);

/** The 22 full-time drivers of 2026, in their cars' colours: there is no grid for 2027 yet. */
export const f1Title: PickOutcome[] = ([
  ["ver", "Max Verstappen", 24, "#3671c6"],
  ["nor", "Lando Norris", 18, "#ff8000"],
  ["lec", "Charles Leclerc", 13, "#e8002d"],
  ["ant", "Kimi Antonelli", 10, "#27f4d2"],
  ["rus", "George Russell", 8, "#27f4d2"],
  ["pia", "Oscar Piastri", 7, "#ff8000"],
  ["ham", "Lewis Hamilton", 5, "#e8002d"],
  ["had", "Isack Hadjar", 1, "#3671c6"],
  ["alo", "Fernando Alonso", 1, "#229971"],
  ["sai", "Carlos Sainz", 1, "#1868d0"],
  ["gas", "Pierre Gasly", 1, "#00a1e0"],
  ["alb", "Alexander Albon", 1, "#1868d0"],
  ["law", "Liam Lawson", 1, "#6692ff"],
  ["lin", "Arvid Lindblad", 1, "#6692ff"],
  ["bea", "Oliver Bearman", 1, "#b6babd"],
  ["oco", "Esteban Ocon", 1, "#b6babd"],
  ["hul", "Nico Hülkenberg", 1, "#ff2d00"],
  ["bor", "Gabriel Bortoleto", 1, "#ff2d00"],
  ["col", "Franco Colapinto", 1, "#00a1e0"],
  ["str", "Lance Stroll", 1, "#229971"],
  ["bot", "Valtteri Bottas", 1, "#aaaaad"],
  ["per", "Sergio Pérez", 1, "#aaaaad"],
] as const).map(([id, label, probabilityPercent, color], index) => ({ id, label, probabilityPercent, color, delta: moves[index] ?? 0 }));
