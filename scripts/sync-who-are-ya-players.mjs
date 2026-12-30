// The Who Are Ya player list: everyone with a StatOz portrait and a full set of facts.
//
// Facts come from the player directory (src/mocks/players/espn.json) where it has the player,
// and from ESPN for the rest. Every football club is read from ESPN, because a directory entry
// can list two clubs. A match has to agree on the name and, in football, on the country of the
// card, so a namesake is never used. Players with a missing fact are left out and printed.
//
// Manual, resumable: node --import tsx scripts/sync-who-are-ya-players.mjs <cacheDir>
// Writes src/features/games/who-are-ya/data/players.generated.ts and any missing web portraits
// (public/assets/players). Nothing calls this on build or page load.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import sharp from "sharp";
import { normalizeName, thumbPath } from "../src/domain/players/index.ts";
import { allPlayerCards } from "../src/features/packs/data/catalog.ts";
import { cardGamePortraitAssets } from "../src/features/packs/data/portrait-assets.card-game.generated.ts";
import { portraitForCard } from "../src/features/packs/data/portraits.ts";

const cache = process.argv[2];
if (!cache) throw Error("Usage: sync-who-are-ya-players.mjs <cacheDir>");
mkdirSync(cache, { recursive: true });

const API = "https://site.web.api.espn.com/apis/common/v3/";
const sportPath = { football: "soccer", cricket: "cricket", basketball: "basketball/nba" };
const espnSport = { football: "soccer", cricket: "cricket", basketball: "basketball" };
const outFile = "src/features/games/who-are-ya/data/players.generated.ts";

/** ESPN's spelling where a search on the card's name finds nobody. */
const espnNames = {
  "Pedri González": "Pedri", "Ederson Moraes": "Ederson", "Tim Weah": "Timothy Weah", "Gio Reyna": "Giovanni Reyna",
  "Cam Johnson": "Cameron Johnson", "Herb Jones": "Herbert Jones", "Lu Dort": "Luguentz Dort", "Jimmy Butler": "Jimmy Butler III",
  "Ron Holland": "Ronald Holland II", "Andrew Robertson": "Andy Robertson", "Hakan Çalhanoğlu": "Hakan Calhanoglu", "Alexander Sørloth": "Alexander Sorloth", "Martin Ødegaard": "Martin Odegaard", "Rasmus Højlund": "Rasmus Hojlund", "Lungisani Ngidi": "Lungi Ngidi", "R. Smaran": "Smaran Ravichandran",
};
/** Card names that are misspelt or longer than the name fans use. */
const displayNames = { "DeAaron Fox": "De'Aaron Fox", "Pedri González": "Pedri", "Ederson Moraes": "Ederson", "T. Natarajan": "T Natarajan" };
/** Art that does not look like the player: they can be guessed, never hidden. As in src/mocks/players/index.ts. */
const wrongLikeness = new Set(["Luka Doncic", "Stephen Curry"]);
/** A mystery player should be one most fans can picture. Card rating from which each sport qualifies. */
const famousFrom = { football: 84, cricket: 86, basketball: 87 };

/**
 * Footballers without a card whom people try first: name|country|position|portrait file. Those with
 * art can be the mystery; the rest can only be guessed.
 */
const footballExtras = [
  "Erling Haaland|Norway|ST|HAALAND", "Mohamed Salah|Egypt|RW|SALAH", "Martin Ødegaard|Norway|CAM/CM|ODEGAARD", "Antoine Griezmann|France|SS/CAM|GRIEZMANN",
  "Achraf Hakimi|Morocco|RB/RWB|HAKIMI", "Alexander Isak|Sweden|ST|ISAK", "Viktor Gyökeres|Sweden|ST|GYOKERES", "Sadio Mané|Senegal|LW|MANE", "Riyad Mahrez|Algeria|RW|MAHREZ",
  "Arda Güler|Türkiye|CAM/RW|GULER", "Hakan Çalhanoğlu|Türkiye|CDM/CM|CALHANOGLU", "Eduardo Camavinga|France|CM/CDM|CAMAVINGA", "Dani Olmo|Spain|CAM/LW|OLMO",
  "Omar Marmoush|Egypt|ST/LW|MARMOUSH", "Scott McTominay|Scotland|CM|MCTOMINAY", "Andrew Robertson|Scotland|LB|ROBERTSON", "Kenan Yildiz|Türkiye|LW/CAM|YILDIZ", "Kalidou Koulibaly|Senegal|CB|KOULIBALY",
  "Alexander Sørloth|Norway|ST|SORLOTH", "Brahim Díaz|Morocco|RW/CAM|B. DIAZ", "Dejan Kulusevski|Sweden|RW/CAM|KULUSEVSKI",
  "Robert Lewandowski|Poland|ST|", "Victor Osimhen|Nigeria|ST|", "Gianluigi Donnarumma|Italy|GK|", "Khvicha Kvaratskhelia|Georgia|LW|", "Rodrygo|Brazil|RW/LW|", "Trent Alexander-Arnold|England|RB|",
  "Jack Grealish|England|LW|", "Raheem Sterling|England|LW/RW|", "Nicolò Barella|Italy|CM|", "Paulo Dybala|Argentina|SS/CAM|", "Luis Suárez|Uruguay|ST|", "Jan Oblak|Slovenia|GK|",
  "Manuel Neuer|Germany|GK|", "Marc-André ter Stegen|Germany|GK|", "Gavi|Spain|CM|", "Fermín López|Spain|CAM/CM|", "Ferran Torres|Spain|ST/LW|", "Désiré Doué|France|LW/RW|", "Bradley Barcola|France|LW|",
  "Estêvão|Brazil|RW|", "Endrick|Brazil|ST|", "Moisés Caicedo|Ecuador|CDM|", "Mohammed Kudus|Ghana|RW/CAM|", "Bryan Mbeumo|Cameroon|RW/ST|", "Dominik Szoboszlai|Hungary|CM/CAM|", "Benjamin Sesko|Slovenia|ST|",
  "Kobbie Mainoo|England|CM|", "Alejandro Garnacho|Argentina|LW|", "Granit Xhaka|Switzerland|CDM/CM|", "Christian Eriksen|Denmark|CM/CAM|", "Rasmus Højlund|Denmark|ST|", "Ibrahima Konaté|France|CB|", "David Raya|Spain|GK|",
];

const directory = new Map(Object.values(JSON.parse(readFileSync("src/mocks/players/espn.json", "utf8"))).map((p) => [`${p.sport}|${normalizeName(p.name)}`, p]));

async function cached(key, url) {
  const file = join(cache, key + ".json");
  if (existsSync(file)) return JSON.parse(readFileSync(file, "utf8"));
  for (let attempt = 0; attempt < 3; attempt += 1) {
    const response = await fetch(url, { signal: AbortSignal.timeout(15000) }).catch(() => null);
    if (response?.ok) {
      const json = await response.json();
      writeFileSync(file, JSON.stringify(json));
      return json;
    }
    if (response?.status === 404) return null;
  }
  return null;
}

const words = (name) => name.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replaceAll("ø", "o").split(/[^a-z]+/).filter(Boolean).sort().join(" ");

async function athleteFor(sport, card) {
  const known = directory.get(`${sport}|${normalizeName(card.name)}`);
  const name = espnNames[card.name] ?? card.name;
  let id = known?.id;
  if (!id) {
    const found = await cached(`search-${sport}-${normalizeName(name)}`, `${API}search?query=${encodeURIComponent(name.normalize("NFD").replace(/[\u0300-\u036f]/g, ""))}&type=player&limit=10`);
    id = found?.items?.find((item) => item.sport === espnSport[sport] && [item.displayName, item.shortName].some((n) => n && words(n) === words(name)))?.id;
  }
  if (!id) return { known };
  const page = await cached(`athlete-${sport}-${id}`, `${API}sports/${sportPath[sport]}/athletes/${id}`);
  return { known, athlete: page?.athlete && { ...page.athlete, league: page.league } };
}

/** The directory has ISO dates. ESPN writes the day first, and a run that finds otherwise stops. */
function bornFrom(known, athlete) {
  if (known?.bio.Born) return known.bio.Born;
  const parts = athlete?.displayDOB?.split("/").map(Number);
  if (!parts || parts.length !== 3) return undefined;
  const [day, month, year] = parts;
  if (month > 12 || day > 31) throw Error(`Unreadable date ${athlete.displayDOB} for ${athlete.displayName}`);
  return `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

/** Short enough for a clue tile, and the names fans use. A club not listed keeps ESPN's name. */
const clubNames = {
  "Atlético de Madrid": "Atlético Madrid", Internazionale: "Inter Milan", "Inter Miami CF": "Inter Miami", "Manchester United": "Man United", "Manchester City": "Man City",
  "AS Roma": "Roma", "Melbourne City FC": "Melbourne City", "Paris Saint-Germain": "PSG", "Bayern München": "Bayern Munich", "TSG Hoffenheim": "Hoffenheim", "PSV Eindhoven": "PSV",
  "Tottenham Hotspur": "Tottenham", "Wolverhampton Wanderers": "Wolves", "West Ham United": "West Ham", "Brighton & Hove Albion": "Brighton", "AFC Bournemouth": "Bournemouth",
  "Eintracht Frankfurt": "Frankfurt", "FC Augsburg": "Augsburg", "FC Porto": "Porto", "AS Monaco": "Monaco", "New England Revolution": "New England", "Nottingham Forest": "Nott'm Forest",
  "Arsenal U21": "Arsenal", "Ajax Amsterdam": "Ajax", "Feyenoord Rotterdam": "Feyenoord", "Orlando City SC": "Orlando City", "Chicago Fire FC": "Chicago Fire", "Al-Shamal": "Al Shamal",
};
const leagueNames = {
  "English Premier League": "Premier League", "Spanish LALIGA": "La Liga", "Italian Serie A": "Serie A", "German Bundesliga": "Bundesliga", "French Ligue 1": "Ligue 1", MLS: "MLS",
  "Saudi Pro League": "Saudi League", "Turkish Super Lig": "Turkish League", "Portuguese Primeira Liga": "Portuguese League", "Dutch Eredivisie": "Dutch League", "Brazilian Serie A": "Brazilian League",
  "English League Championship": "Championship", "Scottish Premiership": "Scottish League", "Australian A-League Men": "A-League", "Japanese J.League": "J.League", "Greek Super League": "Greek League",
  "Mexican Liga BBVA MX": "Liga MX", "Colombian Primera A": "Colombian League", "Russian Premier League": "Russian League", "German 2. Bundesliga": "2. Bundesliga",
};
/** ESPN files these under a cup, not the league their club plays in. */
const leagueOfClub = { Arsenal: "Premier League", "Al Sadd": "Qatar League", "Al Shamal": "Qatar League", "Al Ahli": "Saudi League" };

const inches = (height) => { const m = /(\d+)' ?(\d+)"/.exec(height ?? ""); return m ? Number(m[1]) * 12 + Number(m[2]) : undefined; };
const sameCountry = (a, b) => [a, b].every((c) => /^t(ü|u)rk/i.test(c ?? "")) || normalizeName(a ?? "") === normalizeName(b ?? "") || [a, b].every((c) => ["USA", "United States"].includes(c)) || [a, b].every((c) => /korea/i.test(c ?? ""));

const east = new Set(["ATL", "BOS", "BKN", "CHA", "CHI", "CLE", "DET", "IND", "MIA", "MIL", "NYK", "NY", "ORL", "PHI", "TOR", "WAS", "WSH"]);

const sports = { football: [], cricket: [], basketball: [] };
const skipped = [];
const copies = [];
const usedArt = new Map();

/** A few pictures in the shop are plain black squares; those players get their initials instead. */
const isBlack = async (file) => (await sharp(file).stats()).channels.every(({ max }) => max < 8);

async function build(sport, card) {
  // Matched by card id first: the other list files a few players under a namesake's picture.
  let art = card.art ?? cardGamePortraitAssets[card.id] ?? portraitForCard({ id: card.id });
  if (art !== "" && (!art || !existsSync("public" + art))) return void (card.art !== undefined && skipped.push(`${card.name}: no file ${art}`));
  if (art && usedArt.has(art)) return void skipped.push(`${card.name} (${sport}): shares a picture with ${usedArt.get(art)}`);
  usedArt.set(art, card.name);
  if (art && (await isBlack("public" + art))) art = "";
  const { known, athlete } = await athleteFor(sport, card);
  const born = bornFrom(known, athlete);
  const base = { id: card.id, name: displayNames[card.name] ?? card.name, art: normalizeName(art.split("/").at(-1).replace(/\.\w+$/, "")), position: card.position, born, famous: art && card.rating >= famousFrom[sport] && !wrongLikeness.has(card.name) ? 1 : 0 };
  let facts;
  if (sport === "football") {
    const country = athlete?.citizenship ?? athlete?.flag?.alt ?? known?.country;
    if (athlete && !sameCountry(country, card.country) && !sameCountry(known?.country, card.country) && !sameCountry(athlete.flag?.alt, card.country)) return void skipped.push(`${card.name}: ESPN says ${country}, card says ${card.country}`);
    const full = athlete?.team?.isNational ? undefined : athlete?.team?.displayName;
    const team = clubNames[full] ?? full;
    const league = leagueOfClub[team] ?? leagueNames[athlete?.league?.name];
    if (athlete?.league?.name && !league) return void skipped.push(`${card.name}: no league name for ${full} (${athlete.league.name})`);
    facts = { country: card.country, team, league, number: athlete?.jersey ?? known?.number };
  } else if (sport === "cricket") {
    facts = { country: known?.country ?? athlete?.team?.displayName, team: card.countryCode, bats: known?.bio.Batting ?? athlete?.batStyle?.[0]?.description };
  } else {
    const team = athlete?.team;
    facts = { team: team?.name ?? team?.shortDisplayName, league: team ? (east.has(team.abbreviation) ? "East" : "West") : undefined, height: inches(athlete?.displayHeight ?? known?.bio.Height), number: athlete?.jersey ?? known?.number };
  }
  const player = { ...base, ...facts };
  const missing = Object.entries({ born, ...facts }).filter(([, value]) => value === undefined || value === "").map(([key]) => key);
  if (missing.length > 0) return void skipped.push(`${card.name} (${sport}): no ${missing.join(", ")}`);
  sports[sport].push(player);
  if (!art) return;
  // Only a mystery player is ever shown large.
  for (const [size, width, quality] of [["thumbs", 144, 78], ...(player.famous ? [["photos", 640, 80]] : [])]) {
    const copy = "public" + thumbPath(sport, art, size);
    if (!existsSync(copy)) copies.push({ from: "public" + art, copy, width, quality });
  }
}

const jobs = allPlayerCards.flatMap((card) => {
  const sport = portraitForCard({ id: card.id })?.split("/")[4];
  return sport in sports ? [[sport, card]] : [];
});
for (const extra of footballExtras) {
  const [name, country, position, file] = extra.split("|");
  jobs.push(["football", { id: `extra-${normalizeName(name)}`, name, country, position, rating: 99, art: file && `/assets/shop/portraits/football/${file}.webp` }]);
}
await Promise.all(Array.from({ length: 8 }, async () => { for (let job; (job = jobs.pop()); ) await build(...job); }));

const made = copies.length;
await Promise.all(Array.from({ length: 3 }, async () => {
  for (let job; (job = copies.pop()); ) {
    mkdirSync(dirname(job.copy), { recursive: true });
    await sharp(job.from).resize({ width: job.width, withoutEnlargement: true }).webp({ quality: job.quality }).toFile(job.copy);
  }
}));

const columns = {
  football: ["id", "name", "art", "famous", "position", "born", "country", "team", "league", "number"],
  cricket: ["id", "name", "art", "famous", "position", "born", "country", "team", "bats"],
  basketball: ["id", "name", "art", "famous", "position", "born", "team", "league", "height", "number"],
};
const list = (sport) => sports[sport].sort((a, b) => a.id.localeCompare(b.id)).map((p) => `  ${JSON.stringify(columns[sport].map((key) => p[key]).join("|"))},`).join("\n");
mkdirSync(dirname(outFile), { recursive: true });
writeFileSync(outFile, `// Generated by scripts/sync-who-are-ya-players.mjs on ${new Date().toISOString().slice(0, 10)}. Do not edit by hand.
// Facts from ESPN and the player directory; portraits from the StatOz card art.

${Object.keys(columns).map((sport) => `/** ${columns[sport].join("|")} */\nexport const ${sport}Rows: readonly string[] = [\n${list(sport)}\n];`).join("\n\n")}
`);
console.log(Object.entries(sports).map(([sport, all]) => `${sport} ${all.length} (${all.filter((p) => p.famous).length} can be the mystery)`).join(", "), "·", made, "portrait copies");
console.log("Left out:\n  " + skipped.sort().join("\n  "));
