/**
 * Our own names for the sides ESPN and the match feeds know by number: the ids
 * their pages have, and the colours they wear in Matches.
 */
export type TeamSeed = readonly [id: string, name: string, short: string, color: string, secondary?: string, ink?: string];

const mlsEast: readonly TeamSeed[] = [
  ["nsh", "Nashville SC", "NSH", "#f6e500", "#1f1646", "#081019"],
  ["mia", "Inter Miami CF", "MIA", "#231f20", "#f7b5cd"],
  ["chi", "Chicago Fire FC", "CHI", "#8fd3f4", "#ef3340", "#081019"],
  ["ne", "New England Revolution", "NE", "#0a2240", "#ce0e2d"],
  ["clt", "Charlotte FC", "CLT", "#1f8acb", "#101820", "#081019"],
  ["cin", "FC Cincinnati", "CIN", "#0b3d91", "#f05323"],
  ["nyc", "New York City FC", "NYC", "#9bc9eb", "#6cace4", "#081019"],
  ["rbny", "Red Bull New York", "RBNY", "#d50032", "#ffd400"],
  ["orl", "Orlando City SC", "ORL", "#61259e", "#f5a800"],
  ["tor", "Toronto FC", "TOR", "#c8102e", "#455560"],
  ["dc", "D.C. United", "DC", "#101010", "#ef2b2d"],
  ["phi", "Philadelphia Union", "PHI", "#071b2c", "#b9975b"],
  ["atl", "Atlanta United", "ATL", "#a71930", "#80000b"],
  ["clb", "Columbus Crew", "CLB", "#101010", "#fef200"],
  ["mtl", "CF Montreal", "MTL", "#00529b", "#000000"],
];

const mlsWest: readonly TeamSeed[] = [
  ["sd", "San Diego FC", "SD", "#0b233f", "#00c2cb"],
  ["van", "Vancouver Whitecaps", "VAN", "#ffffff", "#9dc2e3", "#081019"],
  ["min", "Minnesota United", "MIN", "#7a8691", "#8cd2f4", "#081019"],
  ["sea", "Seattle Sounders", "SEA", "#236192", "#5d9732"],
  ["lafc", "Los Angeles FC", "LAFC", "#101010", "#c39e6d"],
  ["por", "Portland Timbers", "POR", "#004812", "#d69a00"],
  ["aus", "Austin FC", "ATX", "#00b140", "#101820", "#081019"],
  ["col", "Colorado Rapids", "COL", "#862633", "#8bb8e8"],
  ["dal", "FC Dallas", "DAL", "#bf0d3e", "#003087"],
  ["rsl", "Real Salt Lake", "RSL", "#013a81", "#b30838"],
  ["stl", "St. Louis CITY SC", "STL", "#e40046", "#001f5b"],
  ["skc", "Sporting Kansas City", "SKC", "#002f65", "#91b0cf"],
  ["hou", "Houston Dynamo", "HOU", "#f68712", "#101820", "#081019"],
  ["lag", "LA Galaxy", "LA", "#00245d", "#f2c75c"],
  ["sj", "San Jose Earthquakes", "SJ", "#0067b1", "#101820"],
];

export const seeds = {
  mls: [...mlsEast, ...mlsWest],
  fifa: [
    ["arg", "Argentina", "ARG", "#75aadb", "#ffffff", "#081019"], ["bra", "Brazil", "BRA", "#ffdf00", "#009c3b", "#081019"], ["england", "England", "ENG", "#ffffff", "#cf081f", "#081019"], ["france", "France", "FRA", "#1e5aa8", "#ef4135"], ["esp", "Spain", "ESP", "#aa151b", "#f1bf00"], ["ger", "Germany", "GER", "#ffffff", "#000000", "#081019"], ["por", "Portugal", "POR", "#046a38", "#da291c"], ["ned", "Netherlands", "NED", "#f36c21", "#ffffff", "#081019"], ["ita", "Italy", "ITA", "#0066b3", "#ffffff"], ["bel", "Belgium", "BEL", "#ef3340", "#ffcd00"], ["cro", "Croatia", "CRO", "#ff0000", "#ffffff"], ["uru", "Uruguay", "URU", "#5cbfeb", "#ffffff", "#081019"], ["usa", "United States", "USA", "#3c3b6e", "#b22234"], ["mex", "Mexico", "MEX", "#006847", "#ce1126"], ["jpn", "Japan", "JPN", "#001e62", "#ffffff"], ["kor", "South Korea", "KOR", "#cd2e3a", "#0047a0"]
  ],
  ipl: [
    ["chennai", "Chennai Super Kings", "CSK", "#ffff3c", "#0081c8", "#081019"], ["mumbai", "Mumbai Indians", "MI", "#004ba0", "#d1ab3e"], ["bengaluru", "Royal Challengers Bengaluru", "RCB", "#d71920", "#f6c344"], ["rajasthan", "Rajasthan Royals", "RR", "#254aa5", "#ea1a85"], ["kolkata", "Kolkata Knight Riders", "KKR", "#3a225d", "#f2c94c"], ["hyderabad", "Sunrisers Hyderabad", "SRH", "#f26522", "#101820", "#081019"], ["delhi", "Delhi Capitals", "DC", "#17449b", "#ef1b2d"], ["punjab", "Punjab Kings", "PBKS", "#ed1b24", "#dcb65a"], ["lucknow", "Lucknow Super Giants", "LSG", "#0057e2", "#00a9e0"], ["gujarat", "Gujarat Titans", "GT", "#1b2133", "#c7a15a"]
  ],
  t20i: [
    ["india", "India", "IND", "#1c4ea0", "#ff9933"], ["australia", "Australia", "AUS", "#ffcd00", "#00843d", "#081019"], ["england", "England", "ENG", "#ffffff", "#cf081f", "#081019"], ["pakistan", "Pakistan", "PAK", "#01411c", "#ffffff"], ["new-zealand", "New Zealand", "NZ", "#101010", "#ffffff"], ["south-africa", "South Africa", "SA", "#007749", "#ffb81c"], ["west-indies", "West Indies", "WI", "#7a0016", "#f9d616"], ["sri-lanka", "Sri Lanka", "SL", "#002b54", "#ffbe29"], ["bangladesh", "Bangladesh", "BAN", "#006a4e", "#f42a41"], ["afghanistan", "Afghanistan", "AFG", "#0066b3", "#d32011"]
  ],
  wnba: [
    ["liberty", "New York Liberty", "NYL", "#6eceb2", "#000000", "#081019"], ["lynx", "Minnesota Lynx", "MIN", "#236192", "#78be20"], ["aces", "Las Vegas Aces", "LVA", "#c8102e", "#c5c7c9"], ["mercury", "Phoenix Mercury", "PHX", "#3c286e", "#f05023"], ["storm", "Seattle Storm", "SEA", "#2c5234", "#fee11a"], ["fever", "Indiana Fever", "IND", "#002d62", "#e03a3e"], ["dream", "Atlanta Dream", "ATL", "#c8102e", "#418fde"], ["wings", "Dallas Wings", "DAL", "#002b5c", "#c4d600"], ["sky", "Chicago Sky", "CHI", "#5091cd", "#ffd520", "#081019"], ["sparks", "Los Angeles Sparks", "LAS", "#552583", "#ffc72c"], ["mystics", "Washington Mystics", "WAS", "#e31837", "#002b5c"], ["sun", "Connecticut Sun", "CON", "#f05023", "#0a2240", "#081019"]
  ],
  tennis: [
  ["alcaraz", "Carlos Alcaraz", "ESP", "#f1bf00", "#aa151b", "#081019"], ["sinner", "Jannik Sinner", "ITA", "#009246", "#ce2b37"], ["djokovic", "Novak Djokovic", "SRB", "#0c4076", "#c6363c"], ["zverev", "Alexander Zverev", "GER", "#101010", "#dd0000"], ["fritz", "Taylor Fritz", "USA", "#3c3b6e", "#b22234"], ["draper", "Jack Draper", "GBR", "#012169", "#c8102e"], ["de-minaur", "Alex de Minaur", "AUS", "#00843d", "#ffcd00"], ["musetti", "Lorenzo Musetti", "ITA", "#009246", "#ce2b37"], ["rune", "Holger Rune", "DEN", "#c60c30", "#ffffff"], ["medvedev", "Daniil Medvedev", "MED", "#1e5aa8", "#ffffff"], ["rublev", "Andrey Rublev", "RUB", "#d52b1e", "#ffffff"], ["paul", "Tommy Paul", "USA", "#3c3b6e", "#b22234"]
  ],
  wta: [
  ["sabalenka", "Aryna Sabalenka", "SAB", "#d22730", "#ffffff"], ["swiatek", "Iga Swiatek", "POL", "#ffffff", "#dc143c", "#081019"], ["gauff", "Coco Gauff", "USA", "#3c3b6e", "#b22234"], ["pegula", "Jessica Pegula", "USA", "#3c3b6e", "#b22234"], ["rybakina", "Elena Rybakina", "KAZ", "#00afca", "#f4ec1c", "#081019"], ["paolini", "Jasmine Paolini", "ITA", "#009246", "#ce2b37"], ["keys", "Madison Keys", "USA", "#3c3b6e", "#b22234"], ["andreeva", "Mirra Andreeva", "AND", "#436f4d", "#ffffff"], ["zheng", "Qinwen Zheng", "CHN", "#de2910", "#ffde00"], ["navarro", "Emma Navarro", "USA", "#3c3b6e", "#b22234"], ["badosa", "Paula Badosa", "ESP", "#aa151b", "#f1bf00"], ["osaka", "Naomi Osaka", "JPN", "#001e62", "#ffffff"]
  ],
  indy: [
  ["palou", "Alex Palou", "PAL", "#0033a0", "#e4002b"], ["oward", "Pato O’Ward", "OWA", "#ff8700", "#101820", "#081019"], ["newgarden", "Josef Newgarden", "NEW", "#d71920", "#f5c400"], ["dixon", "Scott Dixon", "DIX", "#0033a0", "#e4002b"], ["lundgaard", "Christian Lundgaard", "LUN", "#ff8700", "#101820", "#081019"], ["herta", "Colton Herta", "HER", "#ed1c24", "#00529b"], ["kirkwood", "Kyle Kirkwood", "KIR", "#ed1c24", "#00529b"], ["ericsson", "Marcus Ericsson", "ERI", "#ed1c24", "#00529b"], ["power", "Will Power", "POW", "#d71920", "#f5c400"], ["mclaughlin", "Scott McLaughlin", "MCL", "#d71920", "#f5c400"], ["rosenqvist", "Felix Rosenqvist", "ROS", "#6d2077", "#ffffff"], ["malukas", "David Malukas", "MAL", "#0057b8", "#ffffff"]
  ],
} satisfies Record<string, readonly TeamSeed[]>;
