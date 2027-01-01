/**
 * Draws StatOz's own illustrations and writes them where the app loads them:
 *
 *   the sport grounds     public/assets/backgrounds/hub/<sport>-<wide|portrait>.svg
 *   the quiz rooms        public/assets/backgrounds/quiz/<room>-<sport>.svg
 *   the streak's gate     public/assets/backgrounds/streaks/gate-<wide|tall>[-lit].svg
 *   the frames            public/assets/shop/frames/<id>.svg, the Shop's and those of the levels
 *   the player's set      public/assets/shop/stage/<rig|floor>-<wide|phone>.svg
 *   the podium            public/assets/leaderboard/<step-1|step-2|step-3|base>-<wide|phone>.svg
 *   the quiz covers       public/assets/games/quiz/<game>-<layer>.svg
 *                         src/features/games/components/quiz-art.generated.ts
 *
 *   node scripts/draw-illustrations.mjs            write them
 *   node scripts/draw-illustrations.mjs --check    fail if any file is out of date
 *
 * The drawings are in scripts/illustrations. Change them there, never in public.
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

import { covers } from "./illustrations/covers.mjs";
import { shopFrameArt } from "./illustrations/frames.mjs";
import { levelFrameArt } from "./illustrations/level-frames.mjs";
import { podium } from "./illustrations/podium.mjs";
import { scenes } from "./illustrations/scenes.mjs";
import { spotlight } from "./illustrations/spotlight.mjs";
import { gates } from "./illustrations/streak.mjs";
import { formats, worlds } from "./illustrations/worlds.mjs";

const here = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

/** Every file and what belongs in it. */
export function drawAll(root = here) {
  const files = new Map();
  const put = (name, body) => files.set(path.join(root, name), body);

  for (const [world, draw] of Object.entries(worlds)) {
    for (const [format, [width, height]] of Object.entries(formats)) put(`public/assets/backgrounds/hub/${world}-${format}.svg`, draw(width, height));
  }

  for (const [room, draw] of Object.entries(scenes)) put(`public/assets/backgrounds/quiz/${room}.svg`, draw());

  for (const [name, body] of Object.entries(gates())) put(`public/assets/backgrounds/streaks/${name}.svg`, body);

  for (const [id, body] of Object.entries({ ...shopFrameArt, ...levelFrameArt })) put(`public/assets/shop/frames/${id}.svg`, body);
  for (const [name, body] of Object.entries(spotlight)) put(`public/assets/shop/stage/${name}.svg`, body);
  for (const [name, body] of Object.entries(podium)) put(`public/assets/leaderboard/${name}.svg`, body);

  const art = {};
  for (const [game, draw] of Object.entries(covers)) {
    const { pivot, layers } = draw();
    art[game] = { pivot, layers: layers.map(({ id, frames = [] }) => ({ id, asset: `${game}-${id}.svg`, frames })) };
    for (const { id, art: body } of layers) put(`public/assets/games/quiz/${game}-${id}.svg`, body);
  }
  const entries = Object.entries(art).map(([game, scene]) => `  ${JSON.stringify(game)}: ${JSON.stringify(scene)},`);
  put(
    "src/features/games/components/quiz-art.generated.ts",
    `// Drawn by scripts/draw-illustrations.mjs. Do not edit.\nimport type { DiscoveryLayer } from "./discovery-motion";\n\n/** Each quiz's own cover scene; the files are in /assets/games/quiz. */\nexport const quizArt: Record<string, { pivot: number[]; layers: DiscoveryLayer[] }> = {\n${entries.join("\n")}\n};\n`,
  );
  return files;
}

export function writeOrCheck(files, check) {
  const stale = [...files].filter(([file, body]) => !fs.existsSync(file) || fs.readFileSync(file, "utf8").replace(/\r\n/g, "\n") !== body);
  if (check && stale.length) throw Error(`Out-of-date illustrations; run node scripts/draw-illustrations.mjs:\n${stale.map(([file]) => file).join("\n")}`);
  if (check) return 0;
  for (const [file, body] of stale) {
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, body);
  }
  return stale.length;
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  const files = drawAll();
  const check = process.argv.includes("--check");
  const written = writeOrCheck(files, check);
  console.log(check ? `${files.size} illustrations up to date` : `${written} of ${files.size} files written`);
}
