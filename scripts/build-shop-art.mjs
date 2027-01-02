/**
 * The pictures the Shop and the profile stage load, at the size they are shown:
 *
 *   faces     /assets/shop/portraits/<sport>/<name>.*  ->  /assets/shop/faces/<sport>/<name>.webp    320 wide
 *   banners   /assets/shop/banners/<name>.*            ->  /assets/shop/banners/<stage|card>/<name>.webp
 *   coins     /assets/shop/coins/<name>.png            ->  /assets/shop/coins/<name>.webp
 *   the coin  /assets/onboarding/coin.webp             ->  /assets/oz-coins/on-gold.webp             on the gold button
 *
 * It also paints the banners that have no artwork of their own: three from the
 * sport grounds, two drawn here.
 *
 *   node scripts/build-shop-art.mjs            write what is missing
 *   node scripts/build-shop-art.mjs --force    write all of it again
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const shop = path.join(path.resolve(path.dirname(fileURLToPath(import.meta.url)), ".."), "public/assets/shop");
const grounds = path.join(shop, "../backgrounds/hub");
const force = process.argv.includes("--force");
const picture = /\.(png|webp|jpe?g)$/i;
const bare = (file) => file.replace(picture, "");
const files = (dir) => fs.readdirSync(dir, { withFileTypes: true }).filter((entry) => entry.isFile() && picture.test(entry.name)).map((entry) => entry.name);

const W = 1200;
const H = 520;
/** Edges that look brushed, as on the team banners. */
const brushed = (id, seed, scale) => `<filter id="${id}" x="-5%" y="-5%" width="110%" height="110%"><feTurbulence type="fractalNoise" baseFrequency=".012 .09" numOctaves="3" seed="${seed}"/><feDisplacementMap in="SourceGraphic" scale="${scale}" xChannelSelector="R" yChannelSelector="G"/></filter>`;
const drawn = {
  nebula: `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}"><defs>
<linearGradient id="sky" x2="1" y2="1"><stop stop-color="#0a1238"/><stop offset=".5" stop-color="#1a1052"/><stop offset="1" stop-color="#05071c"/></linearGradient>
<filter id="gas" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".0042 .0075" numOctaves="6" seed="11"/><feColorMatrix values="0 0 0 0 .36  0 0 0 0 .87  0 0 0 0 1  2.800 0 0 0 -1.340"/></filter>
<filter id="dust" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".0036 .006" numOctaves="6" seed="42"/><feColorMatrix values="0 0 0 0 .76  0 0 0 0 .3  0 0 0 0 1  0 2.900 0 0 -1.300"/></filter>
<radialGradient id="core"><stop stop-color="#fff"/><stop offset=".12" stop-color="#bff3ff" stop-opacity=".9"/><stop offset=".45" stop-color="#5c7dff" stop-opacity=".35"/><stop offset="1" stop-color="#5c7dff" stop-opacity="0"/></radialGradient></defs>
<rect width="${W}" height="${H}" fill="url(#sky)"/><rect width="${W}" height="${H}" filter="url(#dust)" opacity=".85"/><rect width="${W}" height="${H}" filter="url(#gas)" opacity=".8"/>
<ellipse cx="840" cy="210" rx="260" ry="190" fill="url(#core)"/>
${Array.from({ length: 70 }, (_, i) => { const x = (i * 733) % W, y = (i * 397) % H, r = [0.9, 1.3, 2.1][i % 3]; return `<circle cx="${x}" cy="${y}" r="${r}" fill="#fff" opacity="${[0.5, 0.8, 1][i % 3]}"/>`; }).join("")}</svg>`,
  sunburst: `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}"><defs><radialGradient id="sky" cx=".5" cy="1.050" r=".95"><stop stop-color="#fff1a8"/><stop offset=".2" stop-color="#ffc21a"/><stop offset=".6" stop-color="#ff6a00"/><stop offset="1" stop-color="#8f1405"/></radialGradient>${brushed("brush", 8, 30)}<radialGradient id="sun"><stop stop-color="#fffbe2"/><stop offset=".6" stop-color="#ffe36a"/><stop offset="1" stop-color="#ffb000"/></radialGradient></defs>
<rect width="${W}" height="${H}" fill="url(#sky)"/>
<g filter="url(#brush)">${Array.from({ length: 13 }, (_, i) => { const at = (angle) => `${(600 + 1100 * Math.cos(angle)).toFixed(0)} ${(560 - 1100 * Math.sin(angle)).toFixed(0)}`; const mid = (Math.PI * (i + 0.5)) / 13; return `<path d="M600 560L${at(mid - 0.055)}L${at(mid + 0.055)}z" fill="${["#ffd84a", "#c22a06", "#ffeeb0"][i % 3]}" opacity="${[0.85, 0.6, 0.75][i % 3]}"/>`; }).join("")}
<path d="M600 300a240 240 0 0 1 240 260H360a240 240 0 0 1 240-260z" fill="#7d1004" opacity=".4"/></g><circle cx="600" cy="560" r="205" fill="url(#sun)"/><path d="M300 470h600M340 430h520M420 392h360" stroke="#ff7a00" stroke-width="9" opacity=".8" filter="url(#brush)"/></svg>`,
};

/** [what to read, where it goes, what to do to it] */
const jobs = [];
const add = (from, to, make) => { if (force || !fs.existsSync(to)) jobs.push(async () => { fs.mkdirSync(path.dirname(to), { recursive: true }); await (await make(sharp(from, { density: 120 }))).toFile(to); }); };

/* Gold on gold: brighter than the button, with a dark edge and its shadow under it, so it lies on top without a box round it. */
add(path.join(shop, "../onboarding/coin.webp"), path.join(shop, "../oz-coins/on-gold.webp"), (image) => image.resize(112, 112).modulate({ brightness: 1.1, saturation: 1.12 }).linear(1.16, -10).toBuffer().then((coin) =>
  sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128"><filter id="soft" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="3"/></filter><circle cx="64" cy="67" r="57" fill="#5a2c00" opacity=".75" filter="url(#soft)"/><circle cx="64" cy="62" r="59.500" fill="#5f2f00"/></svg>`)).composite([{ input: coin, left: 8, top: 6 }]).webp({ quality: 88 })));

for (const sport of fs.readdirSync(path.join(shop, "portraits"))) {
  for (const name of files(path.join(shop, "portraits", sport))) add(path.join(shop, "portraits", sport, name), path.join(shop, "faces", sport, `${bare(name)}.webp`), (image) => image.resize({ width: 320, withoutEnlargement: true }).webp({ quality: 78 }));
}
const banner = (from, name) => {
  add(from, path.join(shop, "banners/stage", `${name}.webp`), (image) => image.resize(W, H, { fit: "cover" }).webp({ quality: 76 }));
  add(from, path.join(shop, "banners/card", `${name}.webp`), (image) => image.resize(420, 244, { fit: "cover" }).webp({ quality: 78 }));
};
for (const name of files(path.join(shop, "banners"))) banner(path.join(shop, "banners", name), bare(name));
for (const [name, sport] of Object.entries({ stadium_night: "football", hardwood: "basketball", floodlights: "cricket" })) banner(path.join(grounds, `${sport}-wide.svg`), name);
for (const [name, art] of Object.entries(drawn)) banner(Buffer.from(art), name);
for (const name of files(path.join(shop, "coins")).filter((file) => file.endsWith(".png"))) add(path.join(shop, "coins", name), path.join(shop, "coins", `${bare(name)}.webp`), (image) => image.resize(400, 400).webp({ quality: 80 }));

const total = jobs.length;
await Promise.all(Array.from({ length: 4 }, async () => { for (let job; (job = jobs.pop()); ) await job(); }));
console.log(`${total} pictures written`);
