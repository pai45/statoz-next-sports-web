// Where each player was on the ball this season: heat maps, shot maps, minutes and positions.
// Manual: node scripts/player-maps.mjs fetch <cacheDir>, then node scripts/player-maps.mjs build <cacheDir>.
// `fetch` reads ESPN's play feed for every finished match in the player logs and keeps a small file a match.
// It can be stopped and started again. `build` folds them into src/mocks/players/maps.json.
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const [job, cache] = process.argv.slice(2);
if (!["fetch", "build"].includes(job) || !cache) throw Error("Usage: player-maps.mjs <fetch|build> <cacheDir>");
const folder = join(cache, "plays");
mkdirSync(folder, { recursive: true });
const players = JSON.parse(readFileSync("src/mocks/players/espn.json", "utf8"));
const slugs = { epl: "soccer/leagues/eng.1", laliga: "soccer/leagues/esp.1", mls: "soccer/leagues/usa.1", seriea: "soccer/leagues/ita.1", ligue1: "soccer/leagues/fra.1", bundesliga: "soccer/leagues/ger.1", brasileirao: "soccer/leagues/bra.1", nba: "basketball/leagues/nba" };
// Turkey and Saudi Arabia only have a list of goals and cards.
const tracked = p => slugs[p.teams[0].league] && ["football", "basketball"].includes(p.sport);
/** Matches the app shows as live or upcoming are not in the logs, so they stay out of the maps too. */
const seasonMatches = p => p.matches.filter(m => m.league === p.teams[0].league && !m.partial);

/** Finished matches the app replays as live. They count towards a season's expected goals, as they do towards its goals, and are never shown on their own. */
const replayed = { 401878753: "epl" };

const refId = ref => String(ref ?? "").match(/\/(\d+)(?:\?|$)/)?.[1];
const tenth = v => Math.round(v * 10) / 10;
const clamp = v => Math.min(100, Math.max(0, v));
const onBall = /^(pass|clear|interception|ball-touch|take-on|tackle|cross|blocked-pass|throw-in|free-kick|goal-kick|corner|dispossessed|save|punch|keeper|shield|aerial|shot-|goal|penalty)/;
const isShot = type => /^(shot-|goal(?!-kick)|penalty)/.test(type);

/** How a shot was struck and where it came from. Matches without full tracking only say so in their text. */
function describe(play) {
  const text = play.text ?? "";
  return {
    body: play.contactType?.text ?? (/left footed/i.test(text) ? "Left Foot" : /right footed/i.test(text) ? "Right Foot" : /header/i.test(text) ? "Header" : undefined),
    play: play.penaltyKick || /penalty/i.test(play.type?.type ?? "") ? "Penalty" : play.shotInfo?.text ?? (/from a free kick/i.test(text) ? "Free Kick" : /fast break/i.test(text) ? "Fast Break" : /following a corner/i.test(text) ? "From Corner" : /set piece/i.test(text) ? "Set Piece" : text ? "Regular Play" : undefined),
  };
}
function readFootball(items) {
  const found = {};
  const own = id => found[id] ??= { touches: [], shots: [] };
  let ended = 90;
  // Older matches measure 0 to 1 over half the pitch from the goal attacked, with left and right swapped.
  const placed = items.filter(p => typeof p.fieldPositionX === "number");
  const old = placed.length > 0 && placed.every(p => p.fieldPositionX <= 1.5 && p.fieldPositionY <= 1.5);
  for (const play of items) {
    const type = play.type?.type ?? "", minute = Math.floor((play.clock?.value ?? 0) / 60);
    for (const who of play.participants ?? []) {
      const position = refId(who.position?.$ref), id = refId(who.athlete?.$ref);
      if (id && position && position !== "0") own(id).position ??= Number(position);
    }
    if (minute > 90 && play.period?.number > 2) ended = 120;
    if (type === "substitution") {
      for (const who of play.participants ?? []) {
        const id = refId(who.athlete?.$ref);
        if (!id) continue;
        if (who.type === "subbed-in") own(id).on = Math.min(minute, 90);
        if (who.type === "subbed-out") own(id).off = Math.min(minute, 90);
      }
      continue;
    }
    const actor = refId(play.participants?.[0]?.athlete?.$ref);
    if (!actor || play.shootout || play.ownGoal) continue;
    if (play.redCard || type === "red-card") own(actor).off = Math.min(minute, 90);
    if (typeof play.fieldPositionX !== "number" || typeof play.fieldPositionY !== "number" || !onBall.test(type)) continue;
    const x = old ? 100 - play.fieldPositionX * 50 : play.fieldPositionX, y = old ? 100 - play.fieldPositionY * 100 : play.fieldPositionY;
    own(actor).touches.push(Math.round(clamp(x)), Math.round(clamp(y)));
    if (isShot(type)) own(actor).shots.push({
      minute: play.clock?.displayValue ?? "", x: tenth(clamp(x)), y: tenth(clamp(y)),
      outcome: /^goal|scored/.test(type) || play.scoringPlay ? "goal" : type === "shot-on-target" || /saved/.test(type) ? "saved" : type === "shot-blocked" ? "blocked" : type === "shot-hit-woodwork" ? "woodwork" : "missed",
      ...describe(play), xg: play.expectedGoals, xgot: play.expectedGoalsOnTarget, gy: play.goalPositionY, gz: play.goalPositionZ,
    });
  }
  const full = items.some(p => p.type?.type === "pass");
  return { full, ended, players: found };
}
function readBasketball(items) {
  const found = {};
  for (const play of items) {
    if (!play.shootingPlay || /free throw/i.test(play.type?.text ?? "") || !play.coordinate || Math.abs(play.coordinate.x) > 60 || Math.abs(play.coordinate.y) > 100) continue;
    const actor = refId(play.participants?.[0]?.athlete?.$ref);
    if (!actor) continue;
    (found[actor] ??= { shots: [] }).shots.push({ x: tenth(play.coordinate.x), y: tenth(play.coordinate.y), made: Boolean(play.scoringPlay), three: play.pointsAttempted ? play.pointsAttempted === 3 : /three point|3-pt/i.test(play.text ?? ""), kind: play.type?.text, period: play.period?.number, clock: play.clock?.displayValue });
  }
  return { players: found };
}

async function json(url) {
  for (let attempt = 0; ; attempt += 1) {
    try {
      const answer = await fetch(url, { signal: AbortSignal.timeout(30000) });
      if (answer.ok) return await answer.json();
      if (answer.status === 404) return { items: [] };
      throw Error("HTTP " + answer.status);
    } catch (error) {
      if (attempt >= 4) throw error;
      await new Promise(done => setTimeout(done, 800 * 2 ** attempt));
    }
  }
}

if (job === "fetch") {
  const wanted = new Map(Object.entries(replayed));
  for (const p of players.filter(tracked)) for (const m of seasonMatches(p)) wanted.set(m.id, m.league);
  const waiting = [...wanted].filter(([id]) => !existsSync(join(folder, id + ".json")));
  console.log(`${wanted.size} matches, ${waiting.length} to download`);
  let done = 0, failed = 0;
  await Promise.all(Array.from({ length: 10 }, async () => {
    for (let next = waiting.shift(); next; next = waiting.shift()) {
      const [id, league] = next, base = `https://sports.core.api.espn.com/v2/sports/${slugs[league]}/events/${id}/competitions/${id}/plays?limit=1000&page=`;
      try {
        const first = await json(base + 1), items = first.items ?? [];
        for (let page = 2; page <= (first.pageCount ?? 1); page += 1) items.push(...((await json(base + page)).items ?? []));
        writeFileSync(join(folder, id + ".json"), JSON.stringify({ league, ...(league === "nba" ? readBasketball(items) : readFootball(items)) }));
      } catch (error) { failed += 1; console.log(id, error.message); }
      if (++done % 100 === 0) console.log(done);
    }
  }));
  console.log(`done, ${failed} failed`);
}

/** The spot a line-up gives a player, in the words of a team sheet. */
const spots = { 1: "GK", 2: "CB", 3: "CB", 4: "CB", 5: "CB", 7: "CB", 8: "LB", 9: "RB", 6: "DM", 10: "CM", 11: "CM", 12: "CM", 13: "CM", 15: "CM", 14: "AM", 16: "LM", 17: "RM", 32: "LW", 24: "LW", 33: "RW", 25: "RW", 19: "ST", 20: "ST", 21: "ST", 22: "ST", 23: "ST" };
const outcomes = ["goal", "saved", "woodwork", "missed", "blocked"];
const bodies = ["Left Foot", "Right Foot", "Header"];
const plays = ["Regular Play", "Fast Break", "From Corner", "Free Kick", "Penalty", "Set Piece", "Throw-in Set Piece"];
const wide = 36, deep = 24;
/** Touches as a smooth surface, one character a cell from 0 (cold) to z (the busiest). */
function heatOf(points) {
  const cells = new Float64Array(wide * deep), reach = 1.5;
  for (let i = 0; i < points.length; i += 2) {
    // Left of the pitch is at the top when a team attacks to the right.
    const cx = points[i] / 100 * wide - .5, cy = (100 - points[i + 1]) / 100 * deep - .5;
    for (let y = Math.max(0, Math.floor(cy - 5)); y <= Math.min(deep - 1, cy + 5); y += 1) for (let x = Math.max(0, Math.floor(cx - 5)); x <= Math.min(wide - 1, cx + 5); x += 1)
      cells[y * wide + x] += Math.exp(-((x - cx) ** 2 + (y - cy) ** 2) / (2 * reach ** 2));
  }
  // One corner flag or centre spot should not flatten the rest, so the scale tops out just below the peak.
  const sorted = [...cells].sort((a, b) => b - a), top = sorted[Math.floor(cells.length * .012)] || 1;
  return [...cells].map(v => Math.round(35 * Math.min(1, v / top)).toString(36)).join("");
}
const hundredth = v => Math.round(v * 100) / 100;

if (job === "build") {
  const files = new Map(readdirSync(folder).map(name => [name.slice(0, -5), JSON.parse(readFileSync(join(folder, name), "utf8"))]));
  const out = {};
  let thin = 0;
  for (const p of players.filter(tracked)) {
    const games = seasonMatches(p).filter(m => files.has(m.id));
    if (!games.length) continue;
    if (p.sport === "basketball") {
      const shots = games.flatMap((m, i) => (files.get(m.id).players[p.id]?.shots ?? []).map(shot => [i, Math.round(shot.x), Math.round(shot.y), shot.made ? 1 : 0, shot.three ? 3 : 2]));
      if (shots.length >= 20) out["basketball/" + p.id] = { games: games.map(m => m.id), shots };
      continue;
    }
    const own = games.map(m => ({ m, file: files.get(m.id), me: files.get(m.id).players[p.id] }));
    const full = own.filter(g => g.file.full), touches = full.flatMap(g => g.me?.touches ?? []);
    const shots = own.flatMap(({ me }, i) => (me?.shots ?? []).map(shot => [i, shot.minute, shot.x, shot.y, outcomes.indexOf(shot.outcome), bodies.indexOf(shot.body), plays.indexOf(shot.play),
      ...(shot.xg !== undefined ? [hundredth(shot.xg), hundredth(shot.xgot ?? 0), ...(shot.gy !== undefined && shot.gz !== undefined ? [tenth(shot.gy), tenth(shot.gz)] : [])] : [])]));
    // Only a season with every shot measured has a true total.
    const every = [...own.flatMap(({ me }) => me?.shots ?? []), ...Object.keys(replayed).flatMap(id => files.get(id)?.players[p.id]?.shots ?? [])];
    const sum = key => hundredth(every.reduce((n, shot) => n + (shot[key] ?? 0), 0));
    const measured = every.length && every.length === Number(p.stats.Shots) && every.every(shot => shot.xg !== undefined) ? { xg: [sum("xg"), sum("xgot")] } : {};
    const spot = {};
    for (const { me } of own) if (me?.on === undefined && spots[me?.position]) spot[spots[me.position]] = (spot[spots[me.position]] ?? 0) + 1;
    const line = own.map(({ m, file, me }) => [m.id, !me && !file.full ? null : (me?.off ?? 90) - (me?.on ?? 0), me?.on === undefined && spots[me?.position] ? spots[me.position] : null]);
    // A few dozen touches say nothing about where someone plays.
    const heat = touches.length / 2 >= 100 ? { heat: heatOf(touches), touches: touches.length / 2, over: full.length } : (thin += 1, {});
    out["football/" + p.id] = { games: line, ...heat, ...(shots.length ? { shots } : {}), ...measured, ...(Object.keys(spot).length ? { spots: Object.entries(spot).sort((a, b) => b[1] - a[1]) } : {}) };
  }
  writeFileSync("src/mocks/players/maps.json", "{\n" + Object.keys(out).map(k => JSON.stringify(k) + ":" + JSON.stringify(out[k])).join(",\n") + "\n}\n");
  const all = Object.entries(out);
  console.log(all.length, "players;", all.filter(([, o]) => o.heat).length, "heat maps;", thin, "with too few touches;", all.filter(([k, o]) => k[0] === "b" && o.shots).length, "NBA shot maps");
}
