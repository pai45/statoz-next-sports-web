#!/usr/bin/env node
/**
 * Club logos for Guess the Player's career route.
 *
 * Reads every club named in `features/games/guess-player/data/timelines.ts`,
 * finds the club on ESPN (team search, filtered to the right sport and league),
 * saves a 128-pixel copy under `public/assets/clubs/<sport>/`, and writes the
 * lookup table the route reads, `data/club-logos.generated.ts`.
 *
 * Logos are stored locally rather than hot-linked so the static export works
 * offline and does not depend on ESPN's CDN at play time. A club ESPN has no
 * logo for is left out of the table, and the route falls back to its initials.
 *
 *   node scripts/sync-guess-player-logos.mjs            # resolve + download
 *   node scripts/sync-guess-player-logos.mjs --dry-run  # print what resolves
 */
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

// Next ships sharp; it squares every logo onto the same transparent canvas.
const sharp = createRequire(import.meta.url)("sharp");

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const timelinesFile = path.join(root, "src/features/games/guess-player/data/timelines.ts");
const outFile = path.join(root, "src/features/games/guess-player/data/club-logos.generated.ts");
const assetDir = path.join(root, "public/assets/clubs");
const dryRun = process.argv.includes("--dry-run");
const size = 128;

/**
 * Clubs ESPN does not carry (Indian state sides, European basketball, defunct
 * franchises), or carries under the wrong club: the English Wikipedia article
 * whose lead image is the club or association crest. Checked by eye on
 * 2026-12-07. Anything in neither source keeps its initials.
 */
const wikipedia = {
  football: {
    // ESPN's "Audax" is Audax Italiano (Chile); Bruno Guimarães's was Audax São Paulo.
    Audax: "Grêmio Osasco Audax Esporte Clube",
  },
  cricket: {
    Assam: "Assam cricket team",
    Bihar: "Bihar cricket team",
    // ESPN lists the defunct franchise but its logo file is gone (404).
    "Deccan Chargers": "Deccan Chargers",
    Delhi: "Delhi cricket team",
    Dolphins: "Dolphins (South African cricket team)",
    Gujarat: "Gujarat cricket team",
    Jharkhand: "Jharkhand cricket team",
    Karnataka: "Karnataka cricket team",
    Kerala: "Kerala cricket team",
    "Kochi Tuskers Kerala": "Kochi Tuskers Kerala",
    Maharashtra: "Maharashtra cricket team",
    Mumbai: "Mumbai cricket team",
    Punjab: "Punjab Cricket Association",
    "Uttar Pradesh": "Uttar Pradesh cricket team",
    // ESPN's logo file 404s.
    "Trinidad and Tobago": "Trinidad and Tobago national cricket team",
  },
  basketball: {
    "Illawarra Hawks": "Illawarra Hawks",
    "Mega Basket": "KK Mega Basket",
    "Metropolitans 92": "Metropolitans 92",
    "Nanterre 92": "Nanterre 92",
    "Real Madrid": "Real Madrid Baloncesto",
    Seattle: "Seattle SuperSonics",
  },
};

/**
 * How the timeline's short names read on ESPN. A value starting with `https://`
 * is an exact ESPN logo, used where search would pick the wrong team; `null`
 * means ESPN has no logo for it, so the badge keeps its initials.
 */
const overrides = {
  football: {
    "Man City": "Manchester City",
    "Man United": "Manchester United",
    "Paris SG": "Paris Saint-Germain",
    Inter: "Internazionale",
    Wolves: "Wolverhampton Wanderers",
    Dortmund: "Borussia Dortmund",
    Tottenham: "Tottenham Hotspur",
    Leicester: "Leicester City",
    Norwich: "Norwich City",
    Birmingham: "Birmingham City",
    Brighton: "Brighton & Hove Albion",
    "Athletic Club": "Athletic Club",
    "Racing Club": "Racing Club",
    "Al Hilal": "Al Hilal",
    "Al Nassr": "Al Nassr",
    Sion: "FC Sion",
    "Vitória Guimarães": "Vitoria Guimaraes",
    Audax: "Audax",
    Lille: "Lille",
    Lyon: "Lyon",
    Porto: "FC Porto",
    Monaco: "AS Monaco",
    Genk: "Genk",
    "Sporting CP": "Sporting CP",
    "Inter Miami": "Inter Miami CF",
  },
  cricket: {
    RCB: "Royal Challengers Bengaluru",
    MI: "Mumbai Indians",
    KKR: "Kolkata Knight Riders",
    GT: "Gujarat Titans",
    "Delhi Daredevils": "Delhi Capitals",
    Delhi: null,
    Mumbai: null,
    Gujarat: null,
    Karnataka: null,
    Kerala: null,
    Maharashtra: null,
    Punjab: null,
    Bihar: null,
    Assam: null,
    Jharkhand: null,
    "Uttar Pradesh": null,
    "India U19": "India Under-19s",
  },
  basketball: {
    Atlanta: "Atlanta Hawks",
    Boston: "Boston Celtics",
    Brooklyn: "Brooklyn Nets",
    Charlotte: "Charlotte Hornets",
    Cleveland: "Cleveland Cavaliers",
    Dallas: "Dallas Mavericks",
    Denver: "Denver Nuggets",
    Detroit: "Detroit Pistons",
    "Golden State": "Golden State Warriors",
    Houston: "Houston Rockets",
    Indiana: "Indiana Pacers",
    "LA Clippers": "LA Clippers",
    "LA Lakers": "Los Angeles Lakers",
    Miami: "Miami Heat",
    "Miami Heat": "Miami Heat",
    Milwaukee: "Milwaukee Bucks",
    Minnesota: "Minnesota Timberwolves",
    "New Orleans": "New Orleans Pelicans",
    "New York": "New York Knicks",
    "Oklahoma City": "Oklahoma City Thunder",
    Philadelphia: "Philadelphia 76ers",
    Phoenix: "Phoenix Suns",
    "San Antonio": "San Antonio Spurs",
    Toronto: "Toronto Raptors",
    Utah: "Utah Jazz",
    Seattle: null,
    // College programmes: the men's team, by its full name.
    "Arizona State": "Arizona State Sun Devils",
    California: "California Golden Bears",
    Colorado: "Colorado Buffaloes",
    Davidson: "Davidson Wildcats",
    Duke: "Duke Blue Devils",
    "Fresno State": "Fresno State Bulldogs",
    Georgia: "Georgia Bulldogs",
    Kansas: "Kansas Jayhawks",
    Kentucky: "Kentucky Wildcats",
    Louisville: "Louisville Cardinals",
    "New Mexico State": "New Mexico State Aggies",
    Oklahoma: "Oklahoma Sooners",
    "Oklahoma State": "Oklahoma State Cowboys",
    "San Diego State": "San Diego State Aztecs",
    Villanova: "Villanova Wildcats",
    "Washington State": "Washington State Cougars",
  },
};

/** Which ESPN results count for a sport, best first. */
const accepts = {
  football: (hit) =>
    hit.sport === "soccer" && !/\.w\.|\.wchampions|women|nwsl|wpsl|u\d\d/i.test(`${hit.league} ${hit.name}`),
  cricket: (hit) => hit.sport === "cricket" && !/women/i.test(hit.name),
  basketball: (hit) =>
    hit.sport === "basketball" && !/women|wnba|wbb/i.test(hit.league + hit.name),
};
const leagueRank = {
  basketball: (hit) => (hit.league === "nba" ? 0 : hit.league === "mens-college-basketball" ? 1 : 2),
  football: () => 0,
  cricket: () => 0,
};

const userAgent = "StatOzSportsWeb/1.0 (logo sync)";
const wait = (ms) => new Promise((done) => setTimeout(done, ms));

/** fetch, retried with backoff on 429/5xx: Wikimedia rate-limits bursts. */
async function politeFetch(url, timeout = 30_000) {
  for (let attempt = 0; ; attempt += 1) {
    const response = await fetch(url, {
      headers: { "User-Agent": userAgent },
      signal: AbortSignal.timeout(timeout),
    });
    const retryable = response.status === 429 || response.status >= 500;
    if (!retryable || attempt >= 5) return response;
    const after = Number(response.headers.get("retry-after"));
    await wait(Number.isFinite(after) && after > 0 ? after * 1000 : 2000 * 2 ** attempt);
  }
}

function rowsFor(source, name) {
  const block = source.match(new RegExp(`const ${name}: string\\[\\] = \\[([\\s\\S]*?)\\];`));
  if (!block) throw new Error(`No ${name} in timelines.ts`);
  return [...block[1].matchAll(/"([^"]*)"/g)].map((match) => match[1]);
}

function clubsFrom(rows) {
  const clubs = new Set();
  for (const row of rows) {
    const spells = row.split("|")[1] ?? "";
    if (spells === "") continue;
    for (const spell of spells.split(",")) clubs.add(spell.slice(0, spell.lastIndexOf("@")));
  }
  return [...clubs].sort((a, b) => a.localeCompare(b));
}

function slug(value) {
  return value
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

function plain(value) {
  return slug(value).replace(/-/g, " ");
}

async function search(query) {
  const url = `https://site.web.api.espn.com/apis/search/v2?query=${encodeURIComponent(query)}&limit=10&type=team`;
  const response = await politeFetch(url, 20_000);
  if (!response.ok) throw new Error(`ESPN search ${response.status} for ${query}`);
  const body = await response.json();
  return (body.results ?? [])
    .filter((result) => result.type === "team")
    .flatMap((result) => result.contents ?? [])
    .map((content) => ({
      name: content.displayName ?? "",
      sport: content.sport ?? "",
      league: content.defaultLeagueSlug ?? "",
      logo: content.image?.default ?? "",
    }))
    .filter((hit) => hit.logo !== "");
}

async function fromWikipedia(title) {
  const url = new URL("https://en.wikipedia.org/w/api.php");
  for (const [key, value] of Object.entries({
    action: "query",
    format: "json",
    prop: "pageimages",
    piprop: "thumbnail|original",
    pithumbsize: "330",
    pilicense: "any",
    redirects: "1",
    titles: title,
  })) url.searchParams.set(key, value);
  await wait(500);
  const response = await politeFetch(url, 20_000);
  if (!response.ok) throw new Error(`Wikipedia ${response.status} for ${title}`);
  const page = Object.values((await response.json()).query?.pages ?? {})[0];
  const logo = page?.thumbnail?.source ?? page?.original?.source;
  if (logo === undefined) throw new Error(`Wikipedia has no lead image for ${title}`);
  return { name: page.title, league: "wikipedia", logo };
}

async function resolve(sport, club) {
  const article = wikipedia[sport][club];
  if (article !== undefined) return fromWikipedia(article);
  const override = overrides[sport][club];
  if (override === null) return null;
  if (typeof override === "string" && override.startsWith("https://")) {
    return { name: club, league: "override", logo: override };
  }
  const query = override ?? club;
  const hits = (await search(query)).filter(accepts[sport]);
  if (hits.length === 0) return null;
  const want = plain(query);
  // An exact name beats a prefix match, which beats whatever ranks first.
  const score = (hit) => {
    const name = plain(hit.name);
    const nameScore = name === want ? 0 : name.startsWith(want) || want.startsWith(name) ? 1 : 2;
    return nameScore * 10 + leagueRank[sport](hit);
  };
  return [...hits].sort((a, b) => score(a) - score(b))[0];
}

/** Fetches a logo and fits it, uncropped, into a transparent square PNG. */
async function download(url, file) {
  const response = await politeFetch(url);
  if (!response.ok) throw new Error(`Download ${response.status}: ${url}`);
  const bytes = Buffer.from(await response.arrayBuffer());
  if (bytes.length < 200) throw new Error(`Suspiciously small logo: ${url}`);
  await sharp(bytes)
    .trim({ threshold: 1 })
    .resize(size, size, { fit: "contain", background: { r: 0, g: 0, b: 0, alpha: 0 } })
    .png({ compressionLevel: 9, palette: true })
    .toFile(file);
}

const source = await readFile(timelinesFile, "utf8");
const sports = {
  football: clubsFrom(rowsFor(source, "footballGuessTimelinesRows")),
  cricket: clubsFrom(rowsFor(source, "cricketGuessTimelinesRows")),
  basketball: clubsFrom(rowsFor(source, "basketballGuessTimelinesRows")),
};

const table = {};
const missing = [];
for (const [sport, clubs] of Object.entries(sports)) {
  table[sport] = {};
  if (!dryRun) await mkdir(path.join(assetDir, sport), { recursive: true });
  for (const club of clubs) {
    const hit = await resolve(sport, club);
    if (hit === null) {
      missing.push(`${sport}: ${club}`);
      console.log(`  -- ${sport.padEnd(10)} ${club.padEnd(28)} (no logo, keeps initials)`);
      continue;
    }
    const file = `${slug(club)}.png`;
    if (!dryRun) {
      try {
        await download(hit.logo, path.join(assetDir, sport, file));
      } catch (error) {
        missing.push(`${sport}: ${club} (${error.message})`);
        console.log(`  !! ${sport.padEnd(10)} ${club.padEnd(28)} ${error.message}`);
        continue;
      }
    }
    console.log(`  ok ${sport.padEnd(10)} ${club.padEnd(28)} → ${hit.name} [${hit.league}] ${hit.logo}`);
    table[sport][club] = { src: `/assets/clubs/${sport}/${file}`, espn: hit.name };
  }
}

if (!dryRun) {
  const body = Object.entries(table)
    .map(([sport, clubs]) => {
      const lines = Object.entries(clubs).map(
        ([club, entry]) => `    ${JSON.stringify(club)}: ${JSON.stringify(entry.src)}, // ${entry.espn}`,
      );
      return `  ${sport}: {\n${lines.join("\n")}\n  },`;
    })
    .join("\n");
  await writeFile(
    outFile,
    `// Generated by scripts/sync-guess-player-logos.mjs. Do not edit by hand.\n` +
      `// Club name (as written in timelines.ts) → local logo, sourced from ESPN.\n` +
      `// A club absent here has no logo and its route badge shows initials.\n\n` +
      `export const guessPlayerClubLogos: Record<\n  "football" | "cricket" | "basketball",\n  Readonly<Record<string, string>>\n> = {\n${body}\n};\n`,
  );
  console.log(`\nWrote ${path.relative(root, outFile)}`);
}
console.log(`\n${missing.length} without a logo:\n  ${missing.join("\n  ")}`);
