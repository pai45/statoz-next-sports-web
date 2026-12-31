#!/usr/bin/env node
/**
 * Crests for the clubs on Football Bingo's and Football Grid's axes.
 *
 * Guess the Player's script (`sync-guess-player-logos.mjs`) already stores most
 * of them; this one fetches the clubs only these two boards use, by name from
 * ESPN's team search, onto the same 128-pixel canvas in the same folder, and
 * writes one table from club id to file, `shared/data/club-crests.generated.ts`.
 *
 *   node scripts/sync-club-crests.mjs            # fetch what is missing
 *   node scripts/sync-club-crests.mjs --force    # fetch every one again
 */
import { existsSync } from "node:fs";
import { mkdir, writeFile } from "node:fs/promises";
import { createRequire } from "node:module";
import path from "node:path";
import { fileURLToPath } from "node:url";

const sharp = createRequire(import.meta.url)("sharp");
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const folder = "/assets/clubs/football";
const outFile = path.join(root, "src/features/games/shared/data/club-crests.generated.ts");
const force = process.argv.includes("--force");

/** Club id to a file the other script keeps. */
const kept = {
  acmilan: "ac-milan", arsenal: "arsenal", astonvilla: "aston-villa", atletico: "atletico-madrid", barca: "barcelona", bayern: "bayern-munich",
  benfica: "benfica", boca: "boca-juniors", bremen: "werder-bremen", chelsea: "chelsea", crystalpalace: "crystal-palace", dortmund: "dortmund",
  flamengo: "flamengo", inter: "inter", intermiami: "inter-miami", juventus: "juventus", leicester: "leicester", liverpool: "liverpool", lyon: "lyon",
  mancity: "man-city", manutd: "man-united", monaco: "monaco", newcastle: "newcastle-united", porto: "porto", psg: "paris-sg", realmadrid: "real-madrid",
  realsociedad: "real-sociedad", riverplate: "river-plate", santos: "santos", sporting: "sporting-cp", tottenham: "tottenham", valencia: "valencia", wolfsburg: "vfl-wolfsburg",
};

/** Club id to the club's name on ESPN. */
const wanted = {
  ajax: "Ajax Amsterdam", bordeaux: "Bordeaux", celtic: "Celtic", corinthians: "Corinthians", everton: "Everton", fenerbahce: "Fenerbahce", fluminense: "Fluminense",
  fulham: "Fulham", galatasaray: "Galatasaray", lagalaxy: "LA Galaxy", lazio: "Lazio", leverkusen: "Bayer Leverkusen", marseille: "Marseille", napoli: "Napoli",
  parma: "Parma", psv: "PSV Eindhoven", rangers: "Rangers", roma: "AS Roma", schalke: "Schalke 04", sevilla: "Sevilla", southampton: "Southampton",
  villarreal: "Villarreal", westbrom: "West Bromwich Albion", westham: "West Ham United",
};

const get = async (url) => {
  const response = await fetch(url, { headers: { "User-Agent": "Mozilla/5.0 (logo sync)" }, signal: AbortSignal.timeout(20_000) });
  if (!response.ok) throw new Error(`${response.status} for ${url}`);
  return response;
};
const plain = (value) => value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

async function crestFor(name) {
  const body = await (await get(`https://site.web.api.espn.com/apis/search/v2?query=${encodeURIComponent(name)}&limit=10&type=team`)).json();
  const hits = (body.results ?? []).flatMap((result) => result.contents ?? []).filter((hit) => hit.sport === "soccer" && hit.image?.default && !/\.w\.|\.wchampions|women|nwsl|u\d\d| II$| B$/i.test(`${hit.defaultLeagueSlug} ${hit.displayName}`));
  const hit = hits.find((candidate) => plain(candidate.displayName) === plain(name)) ?? hits[0];
  if (!hit) throw new Error(`No crest for ${name}`);
  return { name: hit.displayName, league: hit.defaultLeagueSlug, logo: hit.image.default };
}

await mkdir(path.join(root, "public", folder), { recursive: true });
const files = { ...kept };
await Promise.all(Object.entries(wanted).map(async ([id, name]) => {
  files[id] = plain(name).replace(/[^a-z0-9]+/g, "-");
  const file = path.join(root, "public", folder, `${files[id]}.png`);
  if (existsSync(file) && !force) return;
  const found = await crestFor(name);
  const image = Buffer.from(await (await get(found.logo)).arrayBuffer());
  await sharp(image).trim().resize(128, 128, { fit: "contain", background: "#0000" }).png({ compressionLevel: 9, palette: true, quality: 90 }).toFile(file);
  console.log(`${id}: ${found.name} (${found.league})`);
}));

const missing = Object.entries(files).filter(([, file]) => !existsSync(path.join(root, "public", folder, `${file}.png`)));
if (missing.length) throw new Error(`No file for ${missing.map(([id]) => id).join(", ")}`);
const lines = Object.entries(files).sort(([a], [b]) => (a < b ? -1 : 1)).map(([id, file]) => `  ${id}: "${folder}/${file}.png",`);
await mkdir(path.dirname(outFile), { recursive: true });
await writeFile(outFile, `// Written by scripts/sync-club-crests.mjs.\n\n/** Club id, as Football Bingo and Football Grid name it, to its crest under \`public/\`. */\nexport const clubCrests: Readonly<Record<string, string>> = {\n${lines.join("\n")}\n};\n`);
console.log(`${lines.length} crests`);
