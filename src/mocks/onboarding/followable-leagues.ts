import type { Sport } from "@/domain/sports";

import type { Club, FollowableLeague } from "@/domain/onboarding";

/**
 * The clubs a player can follow, by league. Kept apart from the fixtures, so a
 * club here never makes an empty section on the home page. Every club carries
 * its two colours and a code: its crest is drawn from those, see club-crest.tsx.
 * No real badge is used for choosing a club. League ids are the fixtures' own.
 */
export const followableLeagues: FollowableLeague[] = [
  {
    sport: "football",
    id: "epl",
    name: "English Premier League",
    shortCode: "EPL",
    teams: [
      { id: "ars", name: "Arsenal", shortName: "ARS", color: "#ef0107", color2: "#ffffff" },
      { id: "avl", name: "Aston Villa", shortName: "AVL", color: "#7a003c", color2: "#95bfe5" },
      { id: "bou", name: "Bournemouth", shortName: "BOU", color: "#da291c", color2: "#111111" },
      { id: "bre", name: "Brentford", shortName: "BRE", color: "#e30613", color2: "#ffffff" },
      { id: "bha", name: "Brighton", shortName: "BHA", color: "#0057b8", color2: "#ffffff" },
      { id: "cfc", name: "Chelsea", shortName: "CFC", color: "#1f4fd6", color2: "#ffffff" },
      { id: "cov", name: "Coventry City", shortName: "COV", color: "#6caddf", color2: "#ffffff" },
      { id: "cry", name: "Crystal Palace", shortName: "CRY", color: "#1b458f", color2: "#d3182f" },
      { id: "eve", name: "Everton", shortName: "EVE", color: "#003399", color2: "#ffffff" },
      { id: "ful", name: "Fulham", shortName: "FUL", color: "#ffffff", color2: "#111111" },
      { id: "hul", name: "Hull City", shortName: "HUL", color: "#f5971d", color2: "#111111" },
      { id: "ips", name: "Ipswich Town", shortName: "IPS", color: "#3a64a3", color2: "#ffffff" },
      { id: "lee", name: "Leeds United", shortName: "LEE", color: "#ffcd00", color2: "#1d428a" },
      { id: "liv", name: "Liverpool", shortName: "LFC", color: "#c8102e", color2: "#f6eb61" },
      { id: "mc", name: "Man City", fullName: "Manchester City", shortName: "MCI", color: "#6cabdd", color2: "#ffffff" },
      { id: "mu", name: "Man United", fullName: "Manchester United", shortName: "MUN", color: "#d5122a", color2: "#fbe122" },
      { id: "new", name: "Newcastle", shortName: "NEW", color: "#edede8", color2: "#111111" },
      { id: "nfo", name: "Nottingham Forest", shortName: "NFO", color: "#dd0000", color2: "#ffffff" },
      { id: "sun", name: "Sunderland", shortName: "SUN", color: "#eb172b", color2: "#ffffff" },
      { id: "tot", name: "Tottenham", shortName: "TOT", color: "#132257", color2: "#ffffff" },
    ],
  },
  {
    sport: "football",
    id: "laliga",
    name: "La Liga",
    shortCode: "LAL",
    teams: [
      { id: "ath", name: "Athletic Club", shortName: "ATH", color: "#ee2523", color2: "#ffffff" },
      { id: "atm", name: "Atletico", fullName: "Atletico Madrid", shortName: "ATM", color: "#cb3524", color2: "#ffffff" },
      { id: "osa", name: "Osasuna", shortName: "OSA", color: "#c8102e", color2: "#0a346f" },
      { id: "cel", name: "Celta Vigo", shortName: "CEL", color: "#6bb5e9", color2: "#ffffff" },
      { id: "ala", name: "Alaves", shortName: "ALA", color: "#123d8b", color2: "#ffffff" },
      { id: "elc", name: "Elche", shortName: "ELC", color: "#006b3c", color2: "#ffffff" },
      { id: "fcb", name: "Barcelona", shortName: "FCB", color: "#a50044", color2: "#004d98" },
      { id: "get", name: "Getafe", shortName: "GET", color: "#00529f", color2: "#ffffff" },
      { id: "lev", name: "Levante", shortName: "LEV", color: "#ae1c28", color2: "#1d4f9c" },
      { id: "mal", name: "Malaga", shortName: "MAL", color: "#76bfe8", color2: "#ffffff" },
      { id: "rac", name: "Racing Santander", shortName: "RAC", color: "#009b4c", color2: "#ffffff" },
      { id: "ray", name: "Rayo Vallecano", shortName: "RAY", color: "#e30613", color2: "#ffffff" },
      { id: "dep", name: "Deportivo La Coruna", shortName: "DEP", color: "#1572c4", color2: "#ffffff" },
      { id: "esp", name: "Espanyol", shortName: "ESP", color: "#0072ce", color2: "#ffffff" },
      { id: "bet", name: "Real Betis", shortName: "BET", color: "#00954c", color2: "#ffffff" },
      { id: "rma", name: "Real Madrid", shortName: "RMA", color: "#f4f6fb", color2: "#d6a11e" },
      { id: "rso", name: "Real Sociedad", shortName: "RSO", color: "#0067b1", color2: "#ffffff" },
      { id: "sev", name: "Sevilla", shortName: "SEV", color: "#d9182b", color2: "#ffffff" },
      { id: "val", name: "Valencia", shortName: "VAL", color: "#f4a900", color2: "#111111" },
      { id: "vil", name: "Villarreal", shortName: "VIL", color: "#ffe667", color2: "#1b4b9b" },
    ],
  },
  {
    sport: "football",
    id: "seriea",
    name: "Serie A",
    shortCode: "SEA",
    teams: [
      { id: "ata", name: "Atalanta", shortName: "ATA", color: "#1d3f8b", color2: "#111111" },
      { id: "bol", name: "Bologna", shortName: "BOL", color: "#cc0000", color2: "#1a2f5a" },
      { id: "cag", name: "Cagliari", shortName: "CAG", color: "#b4142d", color2: "#1a2f5a" },
      { id: "com", name: "Como", shortName: "COM", color: "#004f9e", color2: "#ffffff" },
      { id: "fio", name: "Fiorentina", shortName: "FIO", color: "#5c2d91", color2: "#ffffff" },
      { id: "fro", name: "Frosinone", shortName: "FRO", color: "#ffd700", color2: "#1b56a5" },
      { id: "gen", name: "Genoa", shortName: "GEN", color: "#a71930", color2: "#1a2b50" },
      { id: "int", name: "Inter", fullName: "Internazionale", shortName: "INT", color: "#0068a8", color2: "#111111" },
      { id: "juv", name: "Juventus", shortName: "JUV", color: "#ffffff", color2: "#111111" },
      { id: "laz", name: "Lazio", shortName: "LAZ", color: "#87d8f7", color2: "#ffffff" },
      { id: "lec", name: "Lecce", shortName: "LEC", color: "#e60012", color2: "#ffd700" },
      { id: "mil", name: "AC Milan", fullName: "Milan", shortName: "MIL", color: "#fb090b", color2: "#111111" },
      { id: "mon", name: "Monza", shortName: "MON", color: "#e30613", color2: "#ffffff" },
      { id: "nap", name: "Napoli", shortName: "NAP", color: "#12a0d7", color2: "#ffffff" },
      { id: "par", name: "Parma", shortName: "PAR", color: "#ffd100", color2: "#1b4094" },
      { id: "rom", name: "Roma", shortName: "ROM", color: "#8e1f2f", color2: "#f0bc42" },
      { id: "sas", name: "Sassuolo", shortName: "SAS", color: "#009246", color2: "#111111" },
      { id: "tor", name: "Torino", shortName: "TOR", color: "#8b1c2d", color2: "#ffffff" },
      { id: "udi", name: "Udinese", shortName: "UDI", color: "#000000", color2: "#ffffff" },
      { id: "ven", name: "Venezia", shortName: "VEN", color: "#f47721", color2: "#1f6b43" },
    ],
  },
  {
    sport: "football",
    id: "bundesliga",
    name: "Bundesliga",
    shortCode: "BUN",
    teams: [
      { id: "fca", name: "Augsburg", shortName: "FCA", color: "#ba3733", color2: "#3f8f4f" },
      { id: "ube", name: "Union Berlin", shortName: "FCU", color: "#e30613", color2: "#ffd700" },
      { id: "svw", name: "Werder Bremen", shortName: "SVW", color: "#009a44", color2: "#ffffff" },
      { id: "bvb", name: "Dortmund", shortName: "BVB", color: "#fde100", color2: "#111111" },
      { id: "elv", name: "Elversberg", shortName: "SVE", color: "#000000", color2: "#ffffff" },
      { id: "sge", name: "Frankfurt", shortName: "SGE", color: "#e1000f", color2: "#111111" },
      { id: "scf", name: "Freiburg", shortName: "SCF", color: "#e30613", color2: "#111111" },
      { id: "hsv", name: "Hamburg", shortName: "HSV", color: "#005ca9", color2: "#ffffff" },
      { id: "tsg", name: "Hoffenheim", shortName: "TSG", color: "#1c5dab", color2: "#ffffff" },
      { id: "fck", name: "Koln", fullName: "Cologne", shortName: "KOE", color: "#ed1c24", color2: "#ffffff" },
      { id: "rbl", name: "RB Leipzig", shortName: "RBL", color: "#dd0741", color2: "#001f47" },
      { id: "b04", name: "Leverkusen", shortName: "B04", color: "#e32221", color2: "#111111" },
      { id: "m05", name: "Mainz 05", shortName: "M05", color: "#c41230", color2: "#ffffff" },
      { id: "bmg", name: "M'gladbach", fullName: "Monchengladbach", shortName: "BMG", color: "#000000", color2: "#2fa35a" },
      { id: "bay", name: "Bayern", shortName: "BAY", color: "#dc052d", color2: "#0066b2" },
      { id: "scp", name: "Paderborn", shortName: "SCP", color: "#005ca9", color2: "#111111" },
      { id: "s04", name: "Schalke 04", shortName: "S04", color: "#004b93", color2: "#ffffff" },
      { id: "vfb", name: "Stuttgart", shortName: "VFB", color: "#e32219", color2: "#ffffff" },
    ],
  },
  {
    sport: "football",
    id: "ligue1",
    name: "Ligue 1",
    shortCode: "LI1",
    teams: [
      { id: "ang", name: "Angers", shortName: "SCO", color: "#1a1a1a", color2: "#ffffff" },
      { id: "aja", name: "Auxerre", shortName: "AJA", color: "#0052a5", color2: "#ffffff" },
      { id: "sb29", name: "Brest", shortName: "SB29", color: "#e30613", color2: "#ffffff" },
      { id: "hac", name: "Le Havre", shortName: "HAC", color: "#6caee0", color2: "#0d2c54" },
      { id: "lem", name: "Le Mans", shortName: "LEM", color: "#e30613", color2: "#ffcc00" },
      { id: "rcl", name: "Lens", shortName: "RCL", color: "#e30613", color2: "#fff200" },
      { id: "lor", name: "Lorient", shortName: "FCL", color: "#f58220", color2: "#111111" },
      { id: "losc", name: "Lille", shortName: "LOSC", color: "#d71920", color2: "#20325f" },
      { id: "ol", name: "Lyon", shortName: "OL", color: "#003a8c", color2: "#da291c" },
      { id: "om", name: "Marseille", shortName: "OM", color: "#00a6e0", color2: "#ffffff" },
      { id: "asm", name: "Monaco", shortName: "ASM", color: "#e30613", color2: "#ffffff" },
      { id: "ogcn", name: "Nice", shortName: "OGCN", color: "#d71920", color2: "#111111" },
      { id: "pfc", name: "Paris FC", shortName: "PFC", color: "#1f4e8c", color2: "#ffffff" },
      { id: "psg", name: "Paris SG", shortName: "PSG", color: "#004170", color2: "#da291c" },
      { id: "ren", name: "Rennes", shortName: "SRFC", color: "#e30613", color2: "#111111" },
      { id: "rcs", name: "Strasbourg", shortName: "RCSA", color: "#009fe3", color2: "#ffffff" },
      { id: "tfc", name: "Toulouse", shortName: "TFC", color: "#6a1b9a", color2: "#ffffff" },
      { id: "tro", name: "Troyes", shortName: "TRO", color: "#005ca9", color2: "#ffffff" },
    ],
  },
  {
    sport: "football",
    id: "mls",
    name: "Major League Soccer",
    shortCode: "MLS",
    teams: [
      { id: "mia", name: "Inter Miami", shortName: "MIA", color: "#f7b5cd", color2: "#111111" },
      { id: "lafc", name: "Los Angeles FC", shortName: "LAFC", color: "#111111", color2: "#c39e6d" },
      { id: "lag", name: "LA Galaxy", shortName: "LAG", color: "#f4f6fb", color2: "#00245d" },
      { id: "rbny", name: "Red Bull New York", shortName: "RBNY", color: "#ed1e36", color2: "#ffffff" },
      { id: "nyc", name: "New York City", shortName: "NYC", color: "#6cace4", color2: "#0b1f41" },
      { id: "clb", name: "Columbus Crew", shortName: "CLB", color: "#fedd00", color2: "#111111" },
      { id: "phi", name: "Philadelphia Union", shortName: "PHI", color: "#0b1f2c", color2: "#b1872d" },
      { id: "ne", name: "New England Revolution", shortName: "NE", color: "#0a2240", color2: "#ce0e2d" },
      { id: "tor", name: "Toronto FC", shortName: "TFC", color: "#b81137", color2: "#ffffff" },
      { id: "chi", name: "Chicago Fire", shortName: "CHI", color: "#7ccdef", color2: "#ff0000" },
      { id: "atl", name: "Atlanta United", shortName: "ATL", color: "#80000a", color2: "#111111" },
      { id: "sea", name: "Seattle Sounders", shortName: "SEA", color: "#5d9741", color2: "#005595" },
    ],
  },
  {
    sport: "cricket",
    id: "ipl",
    name: "Indian Premier League",
    shortCode: "IPL",
    teams: [
      { id: "mi", name: "Mumbai", shortName: "MI", color: "#0b5aa5", color2: "#d6ab4b" },
      { id: "csk", name: "Chennai", shortName: "CSK", color: "#f9cd05", color2: "#1e3a8a" },
      { id: "rcb", name: "Bengaluru", shortName: "RCB", color: "#c8102e", color2: "#d6ab4b" },
      { id: "kkr", name: "Kolkata", shortName: "KKR", color: "#3a225d", color2: "#d6ab4b" },
      { id: "rr", name: "Rajasthan", shortName: "RR", color: "#e73895", color2: "#254aa5" },
      { id: "srh", name: "Hyderabad", shortName: "SRH", color: "#f26522", color2: "#111111" },
      { id: "dc", name: "Delhi", shortName: "DC", color: "#17449b", color2: "#e53935" },
      { id: "pbks", name: "Punjab", shortName: "PBKS", color: "#d71920", color2: "#d7d9dc" },
      { id: "gt", name: "Gujarat", shortName: "GT", color: "#1f2b4d", color2: "#c9a75a" },
      { id: "lsg", name: "Lucknow", shortName: "LSG", color: "#2a6fb5", color2: "#f28b2c" },
    ],
  },
  {
    sport: "cricket",
    id: "t20i",
    name: "International T20",
    shortCode: "T20I",
    teams: [
      { id: "ind", name: "India", shortName: "IND", color: "#1d4ed8", color2: "#ff8a1f" },
      { id: "aus", name: "Australia", shortName: "AUS", color: "#ffcd00", color2: "#00664f" },
      { id: "eng", name: "England", shortName: "ENG", color: "#1f3f8f", color2: "#e0243a" },
      { id: "pak", name: "Pakistan", shortName: "PAK", color: "#01411c", color2: "#ffffff" },
      { id: "nz", name: "New Zealand", shortName: "NZ", color: "#111111", color2: "#ffffff" },
      { id: "sa", name: "South Africa", shortName: "SA", color: "#007a4d", color2: "#ffb612" },
      { id: "wi", name: "West Indies", shortName: "WI", color: "#7b0041", color2: "#ffb81c" },
      { id: "sl", name: "Sri Lanka", shortName: "SL", color: "#0a3d91", color2: "#ffc72c" },
      { id: "ban", name: "Bangladesh", shortName: "BAN", color: "#006a4e", color2: "#f42a41" },
      { id: "afg", name: "Afghanistan", shortName: "AFG", color: "#0057b7", color2: "#d32011" },
      { id: "ire", name: "Ireland", shortName: "IRE", color: "#169b62", color2: "#ff883e" },
      { id: "zim", name: "Zimbabwe", shortName: "ZIM", color: "#d40000", color2: "#ffd200" },
    ],
  },
  {
    sport: "basketball",
    id: "nba",
    name: "National Basketball Association",
    shortCode: "NBA",
    teams: [
      { id: "lal", name: "Lakers", shortName: "LAL", color: "#552583", color2: "#fdb927" },
      { id: "gsw", name: "Warriors", shortName: "GSW", color: "#1d428a", color2: "#ffc72c" },
      { id: "bos", name: "Celtics", shortName: "BOS", color: "#007a33", color2: "#ffffff" },
      { id: "mia", name: "Heat", shortName: "MIA", color: "#98002e", color2: "#f9a01b" },
      { id: "nyk", name: "Knicks", shortName: "NYK", color: "#006bb6", color2: "#f58426" },
      { id: "dal", name: "Mavericks", shortName: "DAL", color: "#00538c", color2: "#b8c4ca" },
      { id: "den", name: "Nuggets", shortName: "DEN", color: "#0e2240", color2: "#fec524" },
      { id: "mil", name: "Bucks", shortName: "MIL", color: "#00471b", color2: "#eee1c6" },
      { id: "phi", name: "76ers", shortName: "PHI", color: "#006bb6", color2: "#ed174c" },
      { id: "phx", name: "Suns", shortName: "PHX", color: "#4a2c8f", color2: "#e56020" },
      { id: "okc", name: "Thunder", shortName: "OKC", color: "#007ac1", color2: "#ef3b24" },
      { id: "sas", name: "Spurs", shortName: "SAS", color: "#111111", color2: "#c4ced4" },
      { id: "atl", name: "Hawks", shortName: "ATL", color: "#e03a3e", color2: "#c1d32f" },
      { id: "bkn", name: "Nets", shortName: "BKN", color: "#111111", color2: "#ffffff" },
      { id: "cha", name: "Hornets", shortName: "CHA", color: "#1d1160", color2: "#00788c" },
      { id: "chi", name: "Bulls", shortName: "CHI", color: "#ce1141", color2: "#111111" },
      { id: "cle", name: "Cavaliers", shortName: "CLE", color: "#860038", color2: "#fdbb30" },
      { id: "det", name: "Pistons", shortName: "DET", color: "#1d42ba", color2: "#c8102e" },
      { id: "hou", name: "Rockets", shortName: "HOU", color: "#ce1141", color2: "#c4ced4" },
      { id: "ind", name: "Pacers", shortName: "IND", color: "#002d62", color2: "#fdbb30" },
      { id: "lac", name: "Clippers", shortName: "LAC", color: "#c8102e", color2: "#1d428a" },
      { id: "mem", name: "Grizzlies", shortName: "MEM", color: "#5d76a9", color2: "#12173f" },
      { id: "min", name: "Timberwolves", shortName: "MIN", color: "#0c2340", color2: "#78be20" },
      { id: "nop", name: "Pelicans", shortName: "NOP", color: "#0c2340", color2: "#c8102e" },
      { id: "orl", name: "Magic", shortName: "ORL", color: "#0077c0", color2: "#c4ced4" },
      { id: "por", name: "Trail Blazers", shortName: "POR", color: "#e03a3e", color2: "#111111" },
      { id: "sac", name: "Kings", shortName: "SAC", color: "#5a2d81", color2: "#c4ced4" },
      { id: "tor", name: "Raptors", shortName: "TOR", color: "#ce1141", color2: "#111111" },
      { id: "uta", name: "Jazz", shortName: "UTA", color: "#3e2a84", color2: "#79a3dc" },
      { id: "was", name: "Wizards", shortName: "WAS", color: "#002b5c", color2: "#e31837" },
    ],
  },
  {
    sport: "motorsport",
    id: "f1",
    name: "Formula 1",
    shortCode: "F1",
    teams: [
      { id: "rbr", name: "Red Bull", shortName: "RBR", color: "#1b2a6b", color2: "#ffcc00" },
      { id: "fer", name: "Ferrari", shortName: "FER", color: "#dc0000", color2: "#fff200" },
      { id: "mcl", name: "McLaren", shortName: "MCL", color: "#ff8700", color2: "#111111" },
      { id: "mer", name: "Mercedes", shortName: "MER", color: "#00d2be", color2: "#111111" },
      { id: "ast", name: "Aston Martin", shortName: "AMR", color: "#006f62", color2: "#cedc00" },
      { id: "wil", name: "Williams", shortName: "WIL", color: "#1868db", color2: "#ffffff" },
      { id: "alp", name: "Alpine", shortName: "ALP", color: "#0090ff", color2: "#ff87bc" },
      { id: "rb", name: "Racing Bulls", shortName: "RB", color: "#f4f6fb", color2: "#1e41ff" },
      { id: "haas", name: "Haas", shortName: "HAA", color: "#b6babd", color2: "#e10600" },
      { id: "aud", name: "Audi", shortName: "AUD", color: "#f50537", color2: "#111111" },
      { id: "cad", name: "Cadillac", shortName: "CAD", color: "#c5c7ca", color2: "#111111" },
    ],
  },
  {
    sport: "tennis",
    id: "atp",
    name: "ATP Tour",
    shortCode: "ATP",
    teams: [
      { id: "alcaraz", name: "Carlos Alcaraz", shortName: "ALC", color: "#c60b1e" },
      { id: "sinner", name: "Jannik Sinner", shortName: "SIN", color: "#008c45" },
      { id: "djokovic", name: "Novak Djokovic", shortName: "DJO", color: "#c6363c" },
    ],
  },
  {
    // Individual athletes are fetched per tournament, so there is nothing to
    // pick a favourite from here yet.
    sport: "tennis",
    id: "wimbledon",
    name: "Wimbledon",
    shortCode: "WIM",
    teams: [],
  },
];

/** Every club there is to follow, each under its key. */
export const clubs: readonly Club[] = followableLeagues.flatMap(({ id, sport, shortCode, teams }) => teams.map((team) => ({ ...team, key: `${id}/${team.id}`, sport, league: shortCode })));
const byKey = new Map(clubs.map((club) => [club.key, club]));
export const clubByKey = (key: string): Club | undefined => byKey.get(key);

/** The sports with clubs to pick, and the ones shown before anybody searches. */
export const clubSports: readonly { sport: Sport; label: string; popular: readonly string[] }[] = [
  { sport: "football", label: "Football", popular: ["epl/ars", "laliga/fcb", "bundesliga/bay", "epl/cfc", "bundesliga/bvb", "mls/mia", "seriea/juv", "epl/liv", "epl/mc", "epl/mu", "ligue1/psg", "laliga/rma"] },
  { sport: "cricket", label: "Cricket", popular: [...["ind", "aus", "eng", "pak"].map((id) => `t20i/${id}`), ...["mi", "csk", "rcb", "kkr", "rr", "srh", "dc", "pbks"].map((id) => `ipl/${id}`)] },
  { sport: "basketball", label: "Basketball", popular: clubs.filter((club) => club.sport === "basketball").slice(0, 12).map((club) => club.key) },
  { sport: "motorsport", label: "F1", popular: clubs.filter((club) => club.sport === "motorsport").map((club) => club.key) },
];

/** " inter miami cf ": whole words, so Roma is not in Romania. */
const words = (name: string) => ` ${name.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim()} `;
const known = new Map<string, Club | undefined>();

/**
 * The club a match feed means. Feeds write names their own way, so the longest
 * of our names found in theirs wins: Inter Miami CF is not Inter. A code alone
 * is only believed when the names begin alike: TOR is Torino and Toronto.
 */
export function clubOf(sport: Sport, team: { name: string; shortName: string }): Club | undefined {
  const id = `${sport}|${team.name}|${team.shortName}`;
  if (!known.has(id)) {
    const name = words(team.name);
    const ours = clubs.filter((club) => club.sport === sport).map((club) => ({ club, names: [club.name, club.fullName ?? club.name].map(words) }));
    const named = ours.flatMap(({ club, names }) => names.filter((ourName) => name.includes(ourName)).map(({ length }) => ({ club, length }))).sort((one, two) => two.length - one.length)[0]?.club;
    known.set(id, named ?? ours.find(({ club, names }) => club.shortName.toUpperCase() === team.shortName.toUpperCase() && names[0].slice(0, 5) === name.slice(0, 5))?.club);
  }
  return known.get(id);
}
