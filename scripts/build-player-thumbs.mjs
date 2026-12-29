// Web copies of the portraits the player section uses: 144px for lists, 640px for the large ones.
// Run: node --import tsx scripts/build-player-thumbs.mjs
import { existsSync, mkdirSync } from "node:fs";
import { dirname } from "node:path";
import sharp from "sharp";
import { thumbPath } from "../src/domain/players/index.ts";
import { players, portraitFor } from "../src/mocks/players/index.ts";

const sizes = { thumbs: { width: 144, quality: 78 }, photos: { width: 640, quality: 80 } };
const jobs = new Map(players.flatMap(p => {
  const art = portraitFor(p);
  return art ? Object.keys(sizes).map(size => [thumbPath(p.sport, art, size), { art, ...sizes[size] }]) : [];
}));
let made = 0;
const left = [...jobs].filter(([copy]) => !existsSync("public" + copy));
await Promise.all(Array.from({ length: 4 }, async () => {
  for (let job; (job = left.pop());) {
    const [copy, { art, width, quality }] = job;
    mkdirSync(dirname("public" + copy), { recursive: true });
    await sharp("public" + art).resize({ width, withoutEnlargement: true }).webp({ quality }).toFile("public" + copy);
    made++;
  }
}));
console.log(jobs.size, "copies,", made, "written");
