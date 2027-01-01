#!/usr/bin/env node
/**
 * Builds the ESPN match packs behind the "real data" fixtures: a finished, a
 * live and an upcoming match each for football, basketball and cricket, plus
 * every finished fixture in the catalog (football, cricket, basketball, tennis).
 *
 *   node scripts/sync-espn-matches.mjs            fetch every pack again
 *   node scripts/sync-espn-matches.mjs <id> ...   fetch only these fixtures
 *
 * Each pack is the match exactly as ESPN reported it, converted to the
 * scoreboard shapes the match page reads. Two kinds of "live" exist:
 *
 * - `freeze`: a finished match replayed up to a moment (a football minute, a
 *   cricket over, a basketball clock). Everything before it is the real feed;
 *   stats that ESPN only gives as full-match totals are recounted from the
 *   play-by-play up to it.
 * - `liveSnapshot`: a game that was genuinely in progress when the pack was
 *   fetched. Re-running after it ends keeps the stored pack, so the fixture
 *   stays live, unless --refresh-live is passed.
 *
 * Kickoffs are moved onto the demo timeline (the app's clock starts at
 * matchDemoAnchor, 25 Aug 2026); each pack keeps ESPN's real date in `source`.
 *
 * `attach` entries back a fixture the catalog already defines (its id, crest
 * and demo kickoff stay); the pack supplies the real result and every stat.
 * `expect` pins ESPN's home/away abbreviations so a swapped side fails loudly.
 * Finished packs keep the whole match: every commentary line, ball and play.
 *
 * The F1 weekends (f1-*.json) come from the card_game Dart tool
 * `tool/generate_f1_race.dart --event <id> --out <file>`; a weekend whose race
 * has not run needs that tool's full-field check relaxed. The Dutch weekend,
 * under way in the demo, comes from `scripts/sync-f1-weekend.mjs`.
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const outDir = join(process.cwd(), "src", "mocks", "snapshots", "espn");
/** The players with a page of their own, as "sport/id". */
const profiles = new Set(JSON.parse(readFileSync(join(process.cwd(), "src", "mocks", "players", "espn.json"), "utf8")).map((player) => `${player.sport}/${player.id}`));
const site = "https://site.api.espn.com/apis/site/v2/sports";

/** The fixtures, in the order the sport pages list them. */
const manifest = [
  { id: "401879213", sport: "football", leagueId: "epl", path: "soccer/eng.1", event: "401879213", state: "finished", kickoff: "2026-08-24T12:30:00.000Z", rewardXp: 160, volumeOz: 104200 },
  { id: "401878753", codes: { MNC: "MCI" }, sport: "football", leagueId: "epl", path: "soccer/eng.1", event: "401878753", state: "live", freeze: { minute: 70 }, kickoff: "2026-08-25T12:30:00.000Z", rewardXp: 170, volumeOz: 128600 },
  { id: "401879209", sport: "football", leagueId: "epl", path: "soccer/eng.1", event: "401879209", state: "scheduled", kickoff: "2026-08-25T16:30:00.000Z", rewardXp: 150, volumeOz: 64300 },
  { id: "401909452", sport: "basketball", leagueId: "nba", path: "basketball/nba", event: "401909452", state: "finished", kickoff: "2026-08-24T00:30:00.000Z", rewardXp: 110, volumeOz: 52800 },
  { id: "401909453", sport: "basketball", leagueId: "nba", path: "basketball/nba", event: "401909453", state: "live", liveSnapshot: true, kickoff: "2026-08-25T02:00:00.000Z", rewardXp: 110, volumeOz: 41900 },
  { id: "401937101", sport: "basketball", leagueId: "nba", path: "basketball/nba", event: "401937101", state: "scheduled", kickoff: "2026-08-26T00:00:00.000Z", rewardXp: 130, volumeOz: 77100 },
  { id: "1557461", sport: "cricket", leagueId: "ilt20", path: "cricket/20921", event: "1557461", state: "finished", kickoff: "2026-08-24T14:30:00.000Z", rewardXp: 120, volumeOz: 38400, colors: { "1346027": ["#3a225d", "#d4af37"], "1346030": ["#f26522", "#1b1f4b"] } },
  { id: "1557460", sport: "cricket", leagueId: "ilt20", path: "cricket/20921", event: "1557460", state: "live", freeze: { innings: 2, balls: 90 }, kickoff: "2026-08-25T08:00:00.000Z", rewardXp: 120, volumeOz: 33600, colors: { "1133698": ["#d71920", "#111111"], "1346066": ["#7a1f2b", "#e0b04a"] } },
  { id: "1557462", sport: "cricket", leagueId: "ilt20", path: "cricket/20921", event: "1557462", state: "scheduled", kickoff: "2026-08-25T10:00:00.000Z", rewardXp: 120, volumeOz: 29800, colors: { "1328788": ["#004ba0", "#d1ab3e"], "1133698": ["#d71920", "#111111"] } },
  // The catalog's own finished fixtures, each backed by the real match it shows.
  { id: "401879318", attach: true, expect: ["FUL", "CHE"], sport: "football", leagueId: "epl", path: "soccer/eng.1", event: "401879318", state: "finished" },
  { id: "fifa_fra_eng_result", attach: true, expect: ["FRA", "ENG"], sport: "football", leagueId: "fifa", path: "soccer/fifa.world", event: "760516", state: "finished" },
  { id: "mls_phi_rbny", attach: true, expect: ["PHI", "RBNY"], sport: "football", leagueId: "mls", path: "soccer/usa.1", event: "761665", state: "finished" },
  { id: "mls_ne_tor", attach: true, expect: ["NE", "TOR"], sport: "football", leagueId: "mls", path: "soccer/usa.1", event: "761666", state: "finished" },
  { id: "mls_mia_chi", attach: true, expect: ["MIA", "CHI"], sport: "football", leagueId: "mls", path: "soccer/usa.1", event: "761667", state: "finished" },
  { id: "mls_clb_nyc", attach: true, expect: ["CLB", "NYC"], sport: "football", leagueId: "mls", path: "soccer/usa.1", event: "761668", state: "finished" },
  { id: "1535465", attach: true, expect: ["RCB", "GT"], sport: "cricket", leagueId: "ipl", path: "cricket/8048", event: "1535465", state: "finished" },
  { id: "t20i_ind_pak", attach: true, expect: ["IND", "PAK"], sport: "cricket", leagueId: "t20i", path: "cricket/8604", event: "1512745", state: "finished" },
  { id: "basketball-revamp-20260614-ny-sa", attach: true, expect: ["SA", "NY"], sport: "basketball", leagueId: "nba", path: "basketball/nba", event: "401859967", state: "finished" },
  { id: "wnba_phx_dal_result", attach: true, expect: ["PHX", "DAL"], sport: "basketball", leagueId: "wnba", path: "basketball/wnba", event: "401857207", state: "finished" },
  // Tennis has no summary feed: `event` is the tournament, `competition` the match.
  { id: "atp_alc_djo_result", attach: true, expect: ["Carlos Alcaraz", "Novak Djokovic"], sport: "tennis", leagueId: "atp", path: "tennis/atp", event: "154-2026", competition: "168571", draw: "Men's Singles", state: "finished" },
  // The catalog's own fixtures around the demo's today. `codes` turns ESPN's abbreviations into the catalog's.
  // A preview reads the table as it stands now and the form going into `event`, the sides' next or latest meeting on that ground.
  { id: "epl_mu_ars_today", attach: true, expect: ["MUN", "ARS"], codes: { MAN: "MUN" }, sport: "football", leagueId: "epl", path: "soccer/eng.1", event: "401878697", state: "scheduled" },
  { id: "epl_mu_ars", attach: true, expect: ["MUN", "ARS"], codes: { MAN: "MUN" }, sport: "football", leagueId: "epl", path: "soccer/eng.1", event: "401878697", state: "scheduled" },
  { id: "epl_liv_mci", attach: true, expect: ["LIV", "MCI"], codes: { MNC: "MCI" }, sport: "football", leagueId: "epl", path: "soccer/eng.1", event: "401879264", state: "scheduled" },
  { id: "epl_tot_avl", attach: true, expect: ["TOT", "AVL"], sport: "football", leagueId: "epl", path: "soccer/eng.1", event: "401879269", state: "scheduled" },
  // Last season's match, until this season's (event 401879183, 3 January 2027) has been played.
  { id: "epl_cfc_new", attach: true, expect: ["CHE", "NEW"], sport: "football", leagueId: "epl", path: "soccer/eng.1", event: "740889", state: "live", freeze: { minute: 67 } },
  { id: "nba_lal_gsw", attach: true, expect: ["LAL", "GSW"], codes: { GS: "GSW" }, sport: "basketball", leagueId: "nba", path: "basketball/nba", event: "401910733", state: "scheduled" },
  { id: "wnba_nyl_lva", attach: true, expect: ["NYL", "LVA"], codes: { NY: "NYL", LV: "LVA" }, sport: "basketball", leagueId: "wnba", path: "basketball/wnba", event: "401857321", state: "live", freeze: { period: 4, clock: "7:00" } },
  // The season is over, so its preview is the season's own averages and the form going into the sides' last meeting there.
  { id: "wnba_demo_dal_phx", attach: true, expect: ["DAL", "PHX"], sport: "basketball", leagueId: "wnba", path: "basketball/wnba", event: "401857198", state: "scheduled" },
  // Their second meeting of 2026, at Chennai's ground: `swap` keeps Mumbai first, as the fixture has it.
  { id: "1496576", attach: true, swap: true, expect: ["MI", "CSK"], sport: "cricket", leagueId: "ipl", path: "cricket/8048", event: "1529287", state: "live", freeze: { innings: 2, balls: 60 } },
  // They met once in 2026, at Rajasthan's ground, so this turns the sides round for Bengaluru's home match.
  { id: "ipl_rcb_rr", attach: true, swap: true, venue: "M.Chinnaswamy Stadium, Bengaluru", expect: ["RCB", "RR"], sport: "cricket", leagueId: "ipl", path: "cricket/8048", event: "1527689", state: "scheduled" },
];

const args = process.argv.slice(2);
const refreshLive = args.includes("--refresh-live");
const only = args.filter((arg) => !arg.startsWith("--"));

async function getJson(url) {
  for (let attempt = 1; ; attempt += 1) {
    try {
      const response = await fetch(url, { headers: { "User-Agent": "statoz-sports-web data sync" } });
      if (!response.ok) throw new Error(`${response.status} ${response.statusText}`);
      return await response.json();
    } catch (error) {
      if (attempt >= 3) throw new Error(`${url}: ${error.message}`);
      await new Promise((resolve) => setTimeout(resolve, 800 * attempt));
    }
  }
}

/* ---- shared helpers ------------------------------------------------------ */

const hex = (value, fallback) => (value && /^[0-9a-f]{6}$/i.test(value) ? `#${value.toLowerCase()}` : fallback);
const num = (value) => (value == null || value === "" ? NaN : Number(String(value).replace(/[^0-9.+-]/g, "")));
const clean = (text) => String(text ?? "").replace(/<[^>]+>/g, "").replace(/\s+/g, " ").trim();
const share = (home, away) => (home + away > 0 ? Math.round((home / (home + away)) * 100) : 50);
const realDate = (iso) => new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
const statusLabel = (entry, minute) => (entry.state === "live" ? (minute != null ? `LIVE ${minute}'` : "LIVE") : entry.state === "finished" ? "FULL TIME" : "PRE-MATCH");

/** ESPN's team codes in a text, as the catalog writes them. */
const inCodes = (entry, text) => Object.entries(entry.codes ?? {}).reduce((value, [espn, ours]) => value.replace(new RegExp(`\\b${espn}\\b`, "g"), ours), String(text));

function teamsFrom(summary, entry) {
  const competitors = summary.header.competitions[0].competitors;
  const side = (homeAway) => {
    const competitor = competitors.find((candidate) => candidate.homeAway === homeAway) ?? competitors[homeAway === "home" ? 0 : 1];
    const team = competitor.team;
    const manual = entry.colors?.[team.id];
    return {
      id: String(team.id),
      name: team.displayName,
      shortName: inCodes(entry, team.abbreviation),
      color: manual?.[0] ?? hex(team.color, "#5cdfff"),
      secondaryColor: manual?.[1] ?? hex(team.alternateColor, "#ffffff"),
      score: competitor.score,
      winner: competitor.winner === true || competitor.winner === "true",
      linescores: competitor.linescores ?? [],
    };
  };
  return entry.swap ? { home: side("away"), away: side("home") } : { home: side("home"), away: side("away") };
}

function venueOf(summary) {
  const venue = summary.gameInfo?.venue;
  if (!venue) return "Venue to be confirmed";
  // ESPN cricket venue names already carry the city ("Zayed Cricket Stadium, Abu Dhabi").
  const city = venue.address?.city && !venue.fullName.includes(venue.address.city) ? venue.address.city : undefined;
  const place = [city, venue.address?.state ?? venue.address?.country].filter(Boolean).join(", ");
  return place ? `${venue.fullName} // ${place}` : venue.fullName;
}

function standingsRow(summary, teamId) {
  const groups = summary.standings?.groups ?? summary.standings?.children ?? [];
  for (const group of groups) {
    const entries = group.standings?.entries ?? [];
    const index = entries.findIndex((entry) => String(entry.id ?? entry.team?.id) === String(teamId));
    if (index >= 0) return { position: index + 1, stats: Object.fromEntries((entries[index].stats ?? []).map((stat) => [stat.name, stat])) };
  }
  return undefined;
}

const ordinal = (n) => `${n}${["th", "st", "nd", "rd"][(n % 100 > 10 && n % 100 < 14) || n % 10 > 3 ? 0 : n % 10]}`;

function lastFive(summary, teamId) {
  const entry = (summary.lastFiveGames ?? []).find((candidate) => String(candidate.team?.id) === String(teamId));
  return (entry?.events ?? []).map((event) => event.gameResult).filter(Boolean).join("");
}

/* ---- football ------------------------------------------------------------- */

function placement(text) {
  if (/blocked/i.test(text)) return null;
  const x = /left/i.test(text) ? 24 : /right/i.test(text) ? 76 : 50;
  const y = /top|high/i.test(text) ? 24 : /bottom|low/i.test(text) ? 76 : 50;
  return { x, y, label: `${/top|high/i.test(text) ? "TOP" : /bottom|low/i.test(text) ? "BOTTOM" : "CENTRE"} ${/left/i.test(text) ? "LEFT" : /right/i.test(text) ? "RIGHT" : "CENTRE"}` };
}

const isGoalType = (type) => /^goal/.test(type ?? "") || type === "own-goal" || type === "penalty---scored";
const isShotType = (type) => isGoalType(type) || /^shot-/.test(type ?? "");

const refId = (ref) => String(ref ?? "").match(/\/(\d+)(?:\?|$)/)?.[1];

/**
 * ESPN's older matches place an action by its distance from the goal attacked,
 * 0 to 1 over half the pitch, with left and right swapped. Newer ones run 0 to
 * 100 towards that goal, which is what the app draws.
 */
function onPitch(plays) {
  const placed = plays.filter((play) => typeof play?.fieldPositionX === "number" && typeof play.fieldPositionY === "number");
  if (!placed.length || placed.some((play) => play.fieldPositionX > 1.5 || play.fieldPositionY > 1.5)) return;
  const tenth = (value) => Math.round(value * 10) / 10;
  for (const play of placed) {
    play.fieldPositionX = tenth(100 - play.fieldPositionX * 50);
    play.fieldPositionY = tenth(100 - play.fieldPositionY * 100);
  }
}

/**
 * ESPN's core plays feed: every on-ball event with its pitch position and the
 * athlete on the ball. Reduced to per-player touch clouds by half, plus xG and
 * xG on target per player and per team.
 */
async function footballTracking(entry, sides) {
  const league = entry.path.split("/")[1];
  const tracking = { touches: new Map(), xg: new Map(), xgot: new Map(), teamXg: new Map(), plays: 0, actions: [] };
  for (let page = 1; ; page += 1) {
    const data = await getJson(`https://sports.core.api.espn.com/v2/sports/soccer/leagues/${league}/events/${entry.event}/competitions/${entry.event}/plays?limit=1000&page=${page}`);
    onPitch(data.items ?? []);
    for (const play of data.items ?? []) {
      tracking.plays += 1;
      tracking.actions.push({
        team: sides.find((side) => side.name === cornerWinner(play.text))?.id ?? refId(play.team?.$ref),
        period: play.period?.number ?? 1,
        clock: play.clock?.value ?? 0,
        added: play.addedClock?.value ?? 0,
        minute: play.clock?.displayValue ?? "",
        type: play.type?.type ?? "",
        x: play.fieldPositionX,
        y: play.fieldPositionY,
        xg: play.expectedGoals,
        scoring: Boolean(play.scoringPlay),
        ownGoal: Boolean(play.ownGoal),
        red: Boolean(play.redCard),
        touch: Boolean(play.participants?.length),
        text: clean(play.shortText || play.text),
      });
      if (play.type?.type === "substitution") continue;
      const actor = refId(play.participants?.[0]?.athlete?.$ref);
      if (!actor) continue;
      if (typeof play.fieldPositionX === "number" && typeof play.fieldPositionY === "number") {
        // The feed overflows its frame slightly on balls leaving the pitch.
        const point = { x: Math.round(Math.min(100, Math.max(0, play.fieldPositionX))), y: Math.round(Math.min(100, Math.max(0, play.fieldPositionY))), intensity: 1, period: (play.period?.number ?? 1) >= 2 ? 2 : 1 };
        tracking.touches.set(actor, [...(tracking.touches.get(actor) ?? []), point]);
      }
      if (typeof play.expectedGoals === "number") {
        tracking.xg.set(actor, (tracking.xg.get(actor) ?? 0) + play.expectedGoals);
        const team = refId(play.team?.$ref);
        if (team) tracking.teamXg.set(team, (tracking.teamXg.get(team) ?? 0) + play.expectedGoals);
      }
      if (typeof play.expectedGoalsOnTarget === "number") tracking.xgot.set(actor, (tracking.xgot.get(actor) ?? 0) + play.expectedGoalsOnTarget);
    }
    if (page >= (data.pageCount ?? 1)) break;
  }
  return tracking;
}

/** "Corner, Chelsea. Conceded by Lewis Hall." */
const cornerWinner = (text) => String(text ?? "").match(/^Corner, *(.+?)\. *Conceded/)?.[1];

/** Actions that say nothing about who is pressing: restarts, stoppages, admin. */
const momentumSkip = new Set(["kickoff", "halftime", "start-2nd-half", "end-regular-time", "start-delay", "end-delay", "substitution", "goal-kick", "drop-of-ball", "out", "save", "clear", "punch", "yellow-card", "red-card", "offside"]);
const isShotPlay = (type) => /^shot-|^goal|^penalty---scored|^own-goal/.test(type);

/**
 * Minute-by-minute pressure, FotMob-style: positive when the home side is on
 * top, negative when the away side is. Built only from ESPN's tracked on-ball
 * actions, in each team's attacking direction (x 100 = the goal it attacks):
 * how far up the pitch the ball is played (squared, so the final third
 * dominates), touches in the box, corners won, and shots weighted by xG. The
 * per-minute difference is smoothed within each half and scaled to ±100.
 */
function footballMomentum(actions, home, away, entry, homeScore, awayScore) {
  const cut = entry.freeze ? entry.freeze.minute * 60 : Infinity;
  const inPlay = actions.filter((action) => action.clock <= cut && (action.team === home.id || action.team === away.id));
  const slot = (action) => Math.floor(((action.period === 1 ? action.clock : action.clock - 2700) + action.added) / 60);
  const firstHalf = Math.max(45, ...inPlay.filter((action) => action.period === 1).map((action) => slot(action) + 1));
  const lastSecond = Math.max(firstHalf, ...inPlay.filter((action) => action.period === 2).map((action) => firstHalf + slot(action) + 1));
  const length = entry.freeze ? firstHalf + Math.max(0, entry.freeze.minute - 45) : lastSecond;
  const index = (action) => (action.period === 1 ? Math.min(firstHalf - 1, slot(action)) : Math.min(length - 1, firstHalf + slot(action)));
  const raw = Array.from({ length }, () => 0);
  for (const action of inPlay) {
    if (momentumSkip.has(action.type) || typeof action.x !== "number") continue;
    const x = Math.min(100, Math.max(0, action.x)), y = typeof action.y === "number" ? action.y : 50;
    let weight = x > 50 ? ((x - 50) / 50) ** 2 : 0;
    if (x >= 83 && y >= 21 && y <= 79) weight += 0.6;
    if (action.type === "corner-awarded") weight += 0.6;
    if (isShotPlay(action.type)) weight += 1 + 8 * (typeof action.xg === "number" ? action.xg : 0.08);
    raw[index(action)] += action.team === home.id ? weight : -weight;
  }
  const kernel = [1, 3, 5, 3, 1];
  const smoothed = raw.map((_, at) => {
    const half = at < firstHalf ? [0, firstHalf] : [firstHalf, length];
    let sum = 0, total = 0;
    kernel.forEach((k, offset) => { const near = at + offset - 2; if (near >= half[0] && near < half[1]) { sum += raw[near] * k; total += k; } });
    return total ? sum / total : 0;
  });
  const peak = Math.max(...smoothed.map(Math.abs), 0.001);
  const label = (at) => (at < firstHalf ? (at < 45 ? `${at + 1}'` : `45'+${at - 44}'`) : (at - firstHalf < 45 ? `${at - firstHalf + 46}'` : `90'+${at - firstHalf - 44}'`));

  // Goals and red cards, pinned to their minute and owning side.
  const events = [];
  for (const action of inPlay) {
    if (action.scoring) {
      // ESPN logs an own goal under the team it counts for, so no flip is needed.
      const side = action.team === home.id ? "home" : "away";
      events.push({ index: index(action), side, kind: "goal", minute: action.minute, label: action.text });
    } else if (action.red || action.type === "red-card") {
      events.push({ index: index(action), side: action.team === home.id ? "home" : "away", kind: "red", minute: action.minute, label: action.text });
    }
  }
  const goals = (side) => events.filter((event) => event.kind === "goal" && event.side === side).length;
  if (!entry.freeze && (goals("home") !== homeScore || goals("away") !== awayScore)) throw new Error(`${entry.id}: momentum goals ${goals("home")}-${goals("away")} disagree with ${homeScore}-${awayScore}`);
  return {
    values: smoothed.map((value) => Math.round((value / peak) * 100)),
    labels: raw.map((_, at) => label(at)),
    halfIndex: firstHalf,
    events,
    method: "Pressure from ESPN's tracked on-ball actions: ball position up the pitch, box touches, corners and shots weighted by xG.",
  };
}

/** Not a touch of the ball, or not one a side makes in the opposition box. */
const boxSkip = new Set([...momentumSkip, "corner-awarded", "foul", "throw-in"]);

/**
 * Touches in the opposition penalty area: on-ball actions inside the box's
 * real dimensions (16.5 m deep, 40.3 m wide on a 105 x 68 pitch), in the
 * acting side's attacking direction.
 */
function boxTouches(actions, home, away, entry) {
  const cut = entry.freeze ? entry.freeze.minute * 60 : Infinity;
  const count = { [home.id]: 0, [away.id]: 0 };
  for (const action of actions) {
    if (action.clock > cut || !action.touch || boxSkip.has(action.type) || !(action.team in count)) continue;
    if (action.x >= 84.3 && action.y >= 20.4 && action.y <= 79.6) count[action.team] += 1;
  }
  return count;
}

/** The goal type, the card's reason or the change's detail, the way a match centre lists it. */
function eventDetail(type, text) {
  const line = clean(text);
  if (/^goal|penalty---scored|own-goal/.test(type)) {
    const how = type === "own-goal" || /own goal/i.test(line) ? "Own goal"
      : type === "penalty---scored" || /penalty/i.test(line) ? "Penalty"
      : /header/i.test(line) ? "Header"
      : /left footed/i.test(line) ? "Left foot"
      : /right footed/i.test(line) ? "Right foot"
      : undefined;
    const assist = line.match(/Assisted by ([^.,]+?)(?: with| following|\.|,|$)/)?.[1]?.trim();
    return [how, assist ? `assist ${assist}` : undefined].filter(Boolean).join(" · ") || undefined;
  }
  if (type === "yellow-card" || type === "red-card") {
    if (/second yellow/i.test(line)) return "Second yellow";
    const reason = line.match(/for (?:a |an )?([^.]+)\./i)?.[1]?.trim();
    if (!reason) return undefined;
    if (/foul/i.test(reason)) return "Foul";
    return reason.charAt(0).toUpperCase() + reason.slice(1);
  }
  if (type === "substitution" && /injury/i.test(line)) return "Injury";
  return undefined;
}

/** Each side's last five results before this match, most recent first. */
function formGuide(summary, home, away, matchDate) {
  const before = Date.parse(matchDate);
  const results = (team) => {
    const block = (summary.lastFiveGames ?? []).find((candidate) => String(candidate.team?.id) === team.id);
    return (block?.events ?? [])
      .filter((event) => event.gameResult && Date.parse(event.gameDate) < before)
      .sort((a, b) => Date.parse(b.gameDate) - Date.parse(a.gameDate))
      .slice(0, 5)
      .map((event) => {
        const atHome = String(event.homeTeamId) === team.id;
        const own = Number(atHome ? event.homeTeamScore : event.awayTeamScore), other = Number(atHome ? event.awayTeamScore : event.homeTeamScore);
        return {
          result: event.gameResult,
          score: `${own}-${other}`,
          opponent: event.opponent?.abbreviation ?? "—",
          opponentName: event.opponent?.displayName ?? "",
          venue: atHome ? "home" : "away",
          date: event.gameDate,
          ...(event.competitionName ? { competition: event.competitionName } : {}),
        };
      });
  };
  const guide = { home: results(home), away: results(away) };
  return guide.home.length || guide.away.length ? guide : undefined;
}

/** The meetings before this one (a head-to-head run or this season's series), scored from this fixture's home side. */
function headToHead(summary, home, away, entry) {
  const series = (summary.seasonseries ?? []).find((candidate) => candidate.type === "head-to-head") ?? summary.seasonseries?.[0];
  const league = summary.header.league?.name ?? "";
  const before = Date.parse(summary.header.competitions[0].date);
  const meetings = (series?.events ?? []).filter((event) => String(event.id) !== entry.event && event.statusType?.completed !== false && Date.parse(event.date) < before).map((event) => {
    const of = (id) => event.competitors?.find((competitor) => String(competitor.team?.id) === id);
    const h = of(home.id), a = of(away.id);
    if (!h || !a) return undefined;
    const winner = h.winner ? "home" : a.winner ? "away" : undefined;
    const detail = event.statusType?.detail ?? "";
    const note = /pen/i.test(detail) ? "pens" : /OT/.test(detail) ? detail.replace(/^Final\/?/i, "").trim() || "OT" : undefined;
    return {
      date: event.date,
      competition: clean(event.competitionName ?? league),
      host: h.homeAway === "home" ? "home" : "away",
      homeGoals: Number(h.score) || 0,
      awayGoals: Number(a.score) || 0,
      ...(winner ? { winner } : {}),
      ...(note ? { note } : {}),
    };
  }).filter(Boolean).sort((a, b) => Date.parse(b.date) - Date.parse(a.date));
  if (!meetings.length) return undefined;
  return {
    homeWins: meetings.filter((meeting) => meeting.winner === "home").length,
    draws: meetings.filter((meeting) => !meeting.winner).length,
    awayWins: meetings.filter((meeting) => meeting.winner === "away").length,
    meetings,
  };
}

/** Each sport's table columns: the label and the ESPN standings stat behind it. */
const tableColumns = {
  football: [["P", "gamesPlayed"], ["GD", "pointDifferential"], ["Pts", "points"]],
  basketball: [["W", "wins"], ["L", "losses"], ["PCT", "winPercent"], ["GB", "gamesBehind"]],
  cricket: [["M", "matchesPlayed"], ["W", "matchesWon"], ["L", "matchesLost"], ["NRR", "netrr"], ["Pts", "matchPoints"]],
};

/**
 * The rows of each table holding either side, as ESPN had it when the pack was
 * fetched: a short table (a division) whole, a long one around both sides.
 */
function tableExcerpt(summary, home, away, sport) {
  const columns = tableColumns[sport];
  const groups = summary.standings?.groups ?? summary.standings?.children ?? [];
  const out = [];
  for (const group of groups) {
    const entries = group.standings?.entries ?? [];
    const rowOf = (entry, index) => {
      const stats = Object.fromEntries((entry.stats ?? []).map((stat) => [stat.name, stat]));
      return {
        position: Number(stats.rank?.value) || index + 1,
        teamId: String(entry.id ?? entry.team?.id ?? ""),
        name: typeof entry.team === "string" ? entry.team : entry.team?.displayName ?? "",
        values: columns.map(([, name]) => String(stats[name]?.displayValue ?? "—")),
      };
    };
    const at = [home.id, away.id].map((id) => entries.findIndex((entry) => String(entry.id ?? entry.team?.id) === id)).filter((index) => index >= 0);
    if (!at.length) continue;
    const keep = new Set();
    if (entries.length <= 8) entries.forEach((_, index) => keep.add(index));
    for (const index of at) for (let near = index - 1; near <= index + 1; near += 1) if (near >= 0 && near < entries.length) keep.add(near);
    // Two sides close together read better as one unbroken run.
    if (at.length === 2 && Math.abs(at[0] - at[1]) <= 5) for (let index = Math.min(...at); index <= Math.max(...at); index += 1) keep.add(index);
    const title = clean(group.header || group.name || summary.standings?.name || summary.standings?.header || summary.header?.league?.name || "League table").replace(/^\d{4}(?:-\d{2,4})?\s+/, "").replace(/ Standings$/i, "");
    out.push({ title, total: entries.length, columns: columns.map(([label]) => label), rows: [...keep].sort((a, b) => a - b).map((index) => rowOf(entries[index], index)) });
  }
  return out.length ? { groups: out } : undefined;
}

async function football(entry, summary) {
  const teams = teamsFrom(summary, entry);
  const { home, away } = teams;
  const sideOf = (name) => (name === home.name ? "home" : name === away.name ? "away" : undefined);
  const cut = entry.freeze ? entry.freeze.minute * 60 : Infinity;
  const within = (clock) => (clock?.value ?? 0) <= cut;
  const keyEvents = (summary.keyEvents ?? []).filter((event) => within(event.clock));
  const goals = keyEvents.filter((event) => event.scoringPlay);
  const plays = (summary.commentary ?? []).filter((item) => within(item.time ?? item.play?.clock));
  const pack = base(entry, teams, summary);

  if (entry.state === "scheduled") return footballPreview(entry, summary, pack);

  const homeGoals = goals.filter((goal) => sideOf(goal.team?.displayName) === "home").length;
  const awayGoals = goals.filter((goal) => sideOf(goal.team?.displayName) === "away").length;
  if (!entry.freeze && (homeGoals !== Number(home.score) || awayGoals !== Number(away.score))) {
    throw new Error(`${entry.id}: goal events ${homeGoals}-${awayGoals} disagree with the final score ${home.score}-${away.score}`);
  }
  pack.homeScore = homeGoals;
  pack.awayScore = awayGoals;
  pack.liveMinute = entry.freeze?.minute;
  pack.resultLine = entry.state === "finished"
    ? homeGoals === awayGoals ? `Full time ${homeGoals}-${awayGoals}` : `${homeGoals > awayGoals ? home.name : away.name} won ${Math.max(homeGoals, awayGoals)}-${Math.min(homeGoals, awayGoals)}`
    : undefined;

  // Full-match totals come from the box score; a frozen match recounts what the
  // commentary had logged by then (it matches the box score at full time).
  const counted = { home: {}, away: {} };
  for (const item of summary.commentary ?? []) {
    const type = item.play?.type?.type;
    const side = sideOf(item.play?.team?.displayName);
    if (!side || !type || !within(item.time ?? item.play?.clock)) continue;
    const bump = (key) => { counted[side][key] = (counted[side][key] ?? 0) + 1; };
    if (isShotType(type)) bump("shots");
    if (isGoalType(type) || type === "shot-on-target") bump("onTarget");
    if (type === "offside") bump("offsides");
  }
  // The event's own team is sometimes the side that conceded the corner; its text names the winner.
  for (const item of summary.commentary ?? []) {
    const side = sideOf(cornerWinner(item.text));
    if (side && within(item.time ?? item.play?.clock)) counted[side].corners = (counted[side].corners ?? 0) + 1;
  }
  const cards = (side, kind) => keyEvents.filter((event) => event.type?.type === kind && sideOf(event.team?.displayName) === side).length;
  const boxStat = (side, name) => summary.boxscore?.teams?.find((team) => team.team.displayName === (side === "home" ? home.name : away.name))?.statistics?.find((stat) => stat.name === name);
  const stat = (label, homeValue, awayValue, suffix = "") => ({ label, home: `${homeValue}${suffix}`, away: `${awayValue}${suffix}`, homeValue: Number(homeValue) || 0, awayValue: Number(awayValue) || 0 });
  const stats = [];
  if (entry.freeze) {
    stats.push(stat("SHOTS", counted.home.shots ?? 0, counted.away.shots ?? 0));
    stats.push(stat("ON TARGET", counted.home.onTarget ?? 0, counted.away.onTarget ?? 0));
    stats.push(stat("CORNERS", counted.home.corners ?? 0, counted.away.corners ?? 0));
    stats.push(stat("OFFSIDES", counted.home.offsides ?? 0, counted.away.offsides ?? 0));
    stats.push(stat("YELLOW CARDS", cards("home", "yellow-card"), cards("away", "yellow-card")));
  } else {
    const pick = [["possessionPct", "POSSESSION", "%"], ["totalShots", "SHOTS"], ["shotsOnTarget", "ON TARGET"], ["accuratePasses", "PASSES COMPLETED"], ["passPct", "PASS ACCURACY", "%"], ["wonCorners", "CORNERS"], ["foulsCommitted", "FOULS"], ["yellowCards", "YELLOW CARDS"], ["saves", "SAVES"], ["offsides", "OFFSIDES"]];
    for (const [name, label, suffix] of pick) {
      const h = boxStat("home", name), a = boxStat("away", name);
      if (!h || !a) continue;
      const scale = name === "passPct" ? 100 : 1;
      const hv = Math.round(num(h.displayValue) * scale * 10) / 10, av = Math.round(num(a.displayValue) * scale * 10) / 10;
      stats.push(stat(label, hv, av, suffix ?? ""));
    }
  }
  pack.scoreboard.stats = stats;

  // Timeline: goals, cards and changes, with the match's own markers.
  const timeline = [];
  for (const event of keyEvents) {
    const type = event.type?.type ?? "";
    const side = sideOf(event.team?.displayName);
    const names = (event.participants ?? []).map((participant) => participant.athlete?.displayName).filter(Boolean);
    const minute = event.clock?.displayValue || "";
    if (type === "kickoff") timeline.push({ minute: "0'", type: "score", player: "Kickoff", marker: true, label: "Kickoff" });
    else if (type === "halftime") timeline.push({ minute: minute || "45'", type: "score", player: "Half time", marker: true, label: "Half time" });
    else if (event.scoringPlay) {
      const running = timeline.filter((item) => item.type === "goal");
      const tally = { home: running.filter((item) => item.side === "home").length + (side === "home" ? 1 : 0), away: running.filter((item) => item.side === "away").length + (side === "away" ? 1 : 0) };
      timeline.push({ minute, side, type: "goal", player: names[0] ?? event.team?.displayName ?? "Goal", ...(names[1] ? { secondary: names[1] } : {}), scoreDisplay: `${tally.home}-${tally.away}`, description: clean(event.text), ...(eventDetail(type, event.text) ? { detail: eventDetail(type, event.text) } : {}) });
    } else if (type === "yellow-card" || type === "red-card") timeline.push({ minute, side, type: type === "red-card" ? "red" : "yellow", player: names[0] ?? "Booking", description: clean(event.text), ...(eventDetail(type, event.text) ? { detail: eventDetail(type, event.text) } : {}) });
    else if (type === "substitution") timeline.push({ minute, side, type: "substitution", player: names[0] ?? "Substitute", ...(names[1] ? { secondary: names[1] } : {}), description: clean(event.text) });
  }
  if (entry.state === "finished") timeline.push({ minute: "FT", type: "score", player: "Full time", marker: true, label: "Full time" });
  pack.scoreboard.timeline = timeline;
  pack.scoreboard.scorers = timeline.filter((item) => item.type === "goal").map((goal) => ({ minute: goal.minute, player: goal.player, side: goal.side, note: goal.secondary ? `Assist: ${goal.secondary}` : /header/i.test(goal.description ?? "") ? "Header" : /penalty/i.test(goal.description ?? "") ? "Penalty" : "Goal" }));

  pack.scoreboard.commentary = plays.filter((item) => item.text).map((item) => ({
    minute: item.time?.displayValue || item.play?.clock?.displayValue || "—",
    text: clean(item.text),
    sequence: item.sequence,
    ...(item.play?.type?.type ? { kind: item.play.type.type } : {}),
    ...(sideOf(item.play?.team?.displayName) ? { side: sideOf(item.play.team.displayName), teamName: item.play.team.displayName } : {}),
    ...(item.play?.participants?.length ? { players: item.play.participants.map((participant) => participant.athlete?.displayName).filter(Boolean) } : {}),
  }));

  onPitch(plays.map((item) => item.play));
  pack.scoreboard.shots = plays.filter((item) => isShotType(item.play?.type?.type) && item.play?.fieldPositionX != null && sideOf(item.play.team?.displayName)).map((item) => {
    const type = item.play.type.type;
    return {
      id: String(item.play.id),
      minute: Number.parseInt(item.play.clock?.displayValue ?? item.time?.displayValue ?? "0", 10) || 0,
      period: item.play.period?.number === 2 ? 2 : 1,
      side: sideOf(item.play.team.displayName),
      player: item.play.participants?.[0]?.athlete?.displayName ?? "Unknown player",
      x: item.play.fieldPositionX,
      y: item.play.fieldPositionY,
      outcome: isGoalType(type) ? "goal" : type === "shot-on-target" ? "saved" : type === "shot-blocked" ? "blocked" : "missed",
      detail: clean(item.text),
      goalPlacement: placement(item.text ?? ""),
    };
  });

  // Running shot count per five minutes, with the goals pinned to it.
  const last = entry.freeze ? entry.freeze.minute : 90;
  const ticks = Array.from({ length: Math.floor(last / 5) + 1 }, (_, index) => index * 5);
  const shotsBy = (side, minute) => pack.scoreboard.shots.filter((shot) => shot.side === side && shot.minute <= minute).length;
  pack.scoreboard.trace = {
    title: "SHOT RACE",
    unit: "SHOTS",
    ticks: ticks.map((minute) => `${minute}'`),
    home: ticks.map((minute) => shotsBy("home", minute)),
    away: ticks.map((minute) => shotsBy("away", minute)),
    markers: pack.scoreboard.scorers.map((goal, index, all) => ({ index: Math.min(ticks.length - 1, Math.ceil((Number.parseInt(goal.minute, 10) || 0) / 5)), label: `${goal.player} ${goal.minute}`, side: goal.side, decisive: index === all.length - 1 })),
  };

  const lineup = (roster) => ({
    formation: roster?.formation ?? "—",
    confirmed: true,
    players: (roster?.roster ?? []).filter((player) => player.starter).map((player) => ({ playerId: String(player.athlete.id), name: player.athlete.displayName, shortName: player.athlete.shortName, number: Number(player.jersey) || 0, role: player.position?.abbreviation ?? "—", formationPlace: Number(player.formationPlace) || undefined })),
    substitutes: (roster?.roster ?? []).filter((player) => !player.starter).map((player) => ({ playerId: String(player.athlete.id), name: player.athlete.displayName, shortName: player.athlete.shortName, number: Number(player.jersey) || 0, role: player.position?.abbreviation ?? "—" })),
  });
  const rosterFor = (team) => (summary.rosters ?? []).find((roster) => String(roster.team?.id) === team.id);
  pack.scoreboard.homeLineup = lineup(rosterFor(home));
  pack.scoreboard.awayLineup = lineup(rosterFor(away));

  const tracking = await footballTracking(entry, [home, away]);
  pack.scoreboard.momentum = footballMomentum(tracking.actions, home, away, entry, Number(home.score), Number(away.score));
  // A feed without passes only logs the main events, too few to count touches from.
  const touches = tracking.actions.some((action) => action.type === "pass") ? boxTouches(tracking.actions, home, away, entry) : {};
  const form = formGuide(summary, home, away, summary.header.competitions[0].date);
  if (form) pack.scoreboard.form = form;
  const h2h = headToHead(summary, home, away, entry);
  if (h2h) pack.scoreboard.headToHead = h2h;
  // Today's table already counts a replayed match's result, so it waits for full time.
  const table = entry.freeze ? undefined : tableExcerpt(summary, home, away, "football");
  if (table) pack.scoreboard.table = { ...table, asOf: pack.source.fetchedAt };

  // Player stat sheets are full-match totals, so a frozen match leaves them out.
  if (!entry.freeze) {
    const two = (value) => (Math.round(value * 100) / 100).toFixed(2);
    pack.scoreboard.players = [home, away].flatMap((team) => (rosterFor(team)?.roster ?? []).filter((player) => player.starter || (player.stats ?? []).some((value) => value.name === "subIns" && Number(value.value) > 0)).map((player) => {
      const id = String(player.athlete.id);
      return {
        id,
        name: player.athlete.displayName,
        shortName: player.athlete.shortName,
        teamId: team.id,
        role: player.position?.displayName ?? "—",
        number: String(player.jersey ?? ""),
        stats: [
          ...(player.stats ?? []).filter((value) => value.name !== "appearances" && value.displayValue != null).map((value) => ({ label: value.name.replace(/([A-Z])/g, " $1").toUpperCase(), value: String(value.displayValue) })),
          ...(tracking.xg.has(id) ? [{ label: "EXPECTED GOALS (XG)", value: two(tracking.xg.get(id)) }] : []),
          ...(tracking.xgot.has(id) ? [{ label: "XG ON TARGET", value: two(tracking.xgot.get(id)) }] : []),
          { label: "TOUCHES", value: String(tracking.touches.get(id)?.length ?? 0) },
        ],
        heatmap: tracking.touches.get(id) ?? [],
      };
    }));
    if (tracking.teamXg.size) {
      const hx = tracking.teamXg.get(home.id) ?? 0, ax = tracking.teamXg.get(away.id) ?? 0;
      stats.splice(3, 0, { label: "EXPECTED GOALS (XG)", home: two(hx), away: two(ax), homeValue: Number(two(hx)), awayValue: Number(two(ax)) });
    }
    pack.source.plays = tracking.plays;
  }

  pack.scoreboard.statGroups = footballStatGroups(entry, stats, boxStat, touches, home, away);
  const byLabel = new Map(pack.scoreboard.statGroups.flatMap((group) => group.stats).map((item) => [item.label, item]));
  pack.scoreboard.topStats = ["Ball possession", "Expected goals (xG)", "Total shots", "Touches in opposition box", "Shots on target", "Corners"].map((label) => byLabel.get(label)).filter(Boolean).slice(0, 4);

  const possession = stats.find((item) => item.label === "POSSESSION");
  const shotsStat = stats.find((item) => item.label === "SHOTS");
  const lead = possession ?? shotsStat;
  const homeLeads = lead ? lead.homeValue >= lead.awayValue : true;
  pack.scoreboard.pulse = {
    value: possession ? `${homeLeads ? possession.homeValue : possession.awayValue}%` : `${homeLeads ? shotsStat.homeValue : shotsStat.awayValue}`,
    label: `${homeLeads ? home.shortName : away.shortName} ${possession ? "CONTROL" : "SHOTS"}`,
    caption: possession ? "SHARE OF POSSESSION" : `SHOTS BY ${entry.freeze.minute}'`,
    side: homeLeads ? "home" : "away",
    statusLabel: statusLabel(entry, entry.freeze?.minute),
    subtitle: summary.header.season?.name ?? summary.header.league?.name ?? "Premier League",
    metrics: [
      { label: "SCORE", value: `${homeGoals} - ${awayGoals}` },
      { label: "ON TARGET", value: `${stats.find((item) => item.label === "ON TARGET")?.home ?? "—"} - ${stats.find((item) => item.label === "ON TARGET")?.away ?? "—"}` },
    ],
  };
  pack.scoreboard.intel.facts.push({ label: "SHOTS", value: `${shotsStat?.home ?? "—"} - ${shotsStat?.away ?? "—"}` });
  if (entry.state === "finished") pack.scoreboard.intel.resultNote = pack.resultLine;
  pack.scoreboard.scoreRows = [
    { label: "SCORE", home: String(homeGoals), away: String(awayGoals) },
    ...stats.slice(0, 3).map((item) => ({ label: item.label, home: item.home, away: item.away })),
  ];
  return pack;
}

/**
 * Every figure ESPN publishes for the match, grouped the way a match centre
 * reads them. A replayed match only has what its commentary had logged by then.
 */
function footballStatGroups(entry, stats, boxStat, touches, home, away) {
  const row = (label, h, a, format = (value) => String(value)) => (h == null || a == null || Number.isNaN(h) || Number.isNaN(a) ? undefined : { label, home: format(h), away: format(a), homeValue: Number(h) || 0, awayValue: Number(a) || 0 });
  const value = (side, name) => num(boxStat(side, name)?.displayValue);
  const ratio = (label, made, total) => {
    const hm = value("home", made), ht = value("home", total), am = value("away", made), at = value("away", total);
    if ([hm, ht, am, at].some(Number.isNaN)) return undefined;
    const text = (m, t) => `${m}/${t} (${t ? Math.round((m / t) * 100) : 0}%)`;
    return { label, home: text(hm, ht), away: text(am, at), homeValue: hm, awayValue: am };
  };
  const from = (label) => stats.find((item) => item.label === label);
  const copy = (label, oldLabel) => { const item = from(oldLabel); return item ? { ...item, label } : undefined; };
  const box = row("Touches in opposition box", touches[home.id], touches[away.id]);
  if (entry.freeze) {
    return [
      { title: "Shots", stats: [copy("Total shots", "SHOTS"), copy("Shots on target", "ON TARGET"), box].filter(Boolean) },
      { title: "Set pieces & discipline", stats: [copy("Corners", "CORNERS"), copy("Offsides", "OFFSIDES"), copy("Yellow cards", "YELLOW CARDS")].filter(Boolean) },
    ].filter((group) => group.stats.length);
  }
  const shots = value("home", "totalShots"), awayShots = value("away", "totalShots");
  const offTarget = (side, total) => total - value(side, "shotsOnTarget") - value(side, "blockedShots");
  return [
    { title: "Top stats", stats: [copy("Ball possession", "POSSESSION"), copy("Expected goals (xG)", "EXPECTED GOALS (XG)"), copy("Total shots", "SHOTS"), box].filter(Boolean) },
    { title: "Shots", stats: [
      copy("Shots on target", "ON TARGET"),
      row("Shots off target", offTarget("home", shots), offTarget("away", awayShots)),
      row("Blocked shots", value("home", "blockedShots"), value("away", "blockedShots")),
      value("home", "penaltyKickShots") + value("away", "penaltyKickShots") > 0 ? ratio("Penalties scored", "penaltyKickGoals", "penaltyKickShots") : undefined,
    ].filter(Boolean) },
    { title: "Passing", stats: [
      ratio("Accurate passes", "accuratePasses", "totalPasses"),
      ratio("Accurate crosses", "accurateCrosses", "totalCrosses"),
      ratio("Accurate long balls", "accurateLongBalls", "totalLongBalls"),
      copy("Corners", "CORNERS"),
    ].filter(Boolean) },
    { title: "Defending", stats: [
      ratio("Tackles won", "effectiveTackles", "totalTackles"),
      row("Interceptions", value("home", "interceptions"), value("away", "interceptions")),
      row("Clearances", value("home", "totalClearance"), value("away", "totalClearance")),
      copy("Goalkeeper saves", "SAVES"),
    ].filter(Boolean) },
    { title: "Discipline", stats: [
      copy("Fouls committed", "FOULS"),
      copy("Yellow cards", "YELLOW CARDS"),
      row("Red cards", value("home", "redCards"), value("away", "redCards")),
      copy("Offsides", "OFFSIDES"),
    ].filter(Boolean) },
  ].filter((group) => group.stats.length);
}

function footballPreview(entry, summary, pack) {
  pack.scoreboard.preview = true;
  const { home, away } = pack.teams;
  const rows = [home, away].map((team) => standingsRow(summary, team.id));
  const stat = (label, key, transform = (value) => value) => {
    const h = rows[0]?.stats[key], a = rows[1]?.stats[key];
    if (!h || !a) return undefined;
    return { label, home: transform(h.displayValue), away: transform(a.displayValue), homeValue: Number(h.value) || 0, awayValue: Number(a.value) || 0 };
  };
  pack.scoreboard.stats = [
    rows[0] && rows[1] ? { label: "LEAGUE POSITION", home: ordinal(rows[0].position), away: ordinal(rows[1].position), homeValue: 21 - rows[0].position, awayValue: 21 - rows[1].position } : undefined,
    stat("POINTS", "points"), stat("WINS", "wins"), stat("DRAWS", "ties"), stat("LOSSES", "losses"), stat("GOALS FOR", "pointsFor"), stat("GOALS AGAINST", "pointsAgainst"), stat("GOAL DIFFERENCE", "pointDifferential"),
  ].filter(Boolean);
  const series = summary.seasonseries?.[0];
  const form = [home, away].map((team) => lastFive(summary, team.id) || "—");
  pack.scoreboard.intel.facts.push({ label: "FORM (LAST 5)", value: `${home.shortName} ${form[0]} // ${away.shortName} ${form[1]}` });
  if (series) pack.scoreboard.intel.facts.push({ label: "HEAD TO HEAD", value: inCodes(entry, series.summary) });
  pack.scoreboard.facts.push({ label: "FORM", value: `${form[0]} - ${form[1]}` });
  const higher = rows[0] && rows[1] ? (rows[0].position <= rows[1].position ? "home" : "away") : "home";
  const leader = higher === "home" ? home : away, leaderRow = rows[higher === "home" ? 0 : 1];
  pack.scoreboard.pulse = {
    value: leaderRow ? ordinal(leaderRow.position) : "—",
    label: `${leader.shortName} IN THE TABLE`,
    caption: "LEAGUE POSITION",
    side: higher,
    statusLabel: "PRE-MATCH",
    subtitle: summary.header.season?.name ?? "Premier League",
    metrics: [
      { label: "POINTS", value: `${rows[0]?.stats.points?.displayValue ?? "—"} - ${rows[1]?.stats.points?.displayValue ?? "—"}` },
      { label: "H2H", value: series ? inCodes(entry, series.summary) : "—" },
    ],
  };
  pack.scoreboard.scoreRows = pack.scoreboard.stats.slice(0, 3).map((item) => ({ label: item.label, home: item.home, away: item.away }));
  pack.scoreboard.homeLineup = { formation: "TBC", confirmed: false, players: [], substitutes: [] };
  pack.scoreboard.awayLineup = { formation: "TBC", confirmed: false, players: [], substitutes: [] };
  pack.scoreboard.timeline = [];
  pack.scoreboard.commentary = [];
  return pack;
}

/* ---- basketball ----------------------------------------------------------- */

/** Seconds into the game at a play: quarters of 12 minutes (10 in the WNBA), overtimes of 5. */
function gameSeconds(entry, period, clock) {
  const quarter = entry.leagueId === "wnba" ? 600 : 720;
  const [m, sec] = String(clock ?? "0").includes(":") ? String(clock).split(":").map(Number) : [0, Number(clock) || 0];
  const left = (m || 0) * 60 + (sec || 0);
  const start = period <= 4 ? (period - 1) * quarter : 4 * quarter + (period - 5) * 300;
  const length = period <= 4 ? quarter : 300;
  return { at: Math.round(start + length - left), start, length };
}

/**
 * The score after every basket against game time, the periods it was played
 * in, the unanswered runs worth naming, and the lead figures a game flow reads.
 */
function basketballFlow(entry, plays) {
  const quarter = entry.leagueId === "wnba" ? 600 : 720;
  const flow = { t: [0], home: [0], away: [0], periods: [], regulation: 4 * quarter, runs: [], largestLead: { home: 0, away: 0 }, leadChanges: 0, ties: 0 };
  const seen = new Set();
  for (const play of plays) {
    const period = play.period?.number ?? 1;
    if (!seen.has(period)) {
      seen.add(period);
      const { start, length } = gameSeconds(entry, period, "0:00");
      flow.periods.push({ label: period <= 4 ? `Q${period}` : `OT${period - 4}`, start, end: start + length });
    }
    if (!play.scoringPlay) continue;
    const { at } = gameSeconds(entry, period, play.clock?.displayValue);
    flow.t.push(at); flow.home.push(play.homeScore); flow.away.push(play.awayScore);
  }
  let leader = 0, run;
  for (let index = 1; index < flow.t.length; index += 1) {
    const margin = flow.home[index] - flow.away[index];
    flow.largestLead.home = Math.max(flow.largestLead.home, margin);
    flow.largestLead.away = Math.max(flow.largestLead.away, -margin);
    const now = Math.sign(margin);
    if (now === 0 && leader !== 0) flow.ties += 1;
    if (now !== 0 && leader !== 0 && now !== leader) flow.leadChanges += 1;
    if (now !== 0) leader = now;
    const side = flow.home[index] > flow.home[index - 1] ? "home" : "away";
    const points = side === "home" ? flow.home[index] - flow.home[index - 1] : flow.away[index] - flow.away[index - 1];
    if (run?.side === side) { run.points += points; run.end = flow.t[index]; }
    else {
      if (run?.points >= 8) flow.runs.push(run);
      run = { side, points, start: flow.t[index - 1], end: flow.t[index] };
    }
  }
  if (run?.points >= 8) flow.runs.push(run);
  flow.runs = flow.runs.sort((a, b) => b.points - a.points).slice(0, 4);
  return flow;
}

/** A live game's play list can trail its scoreboard, so the flow ends on the scoreboard's score at its clock. */
function closeLiveFlow(entry, flow, period, clock, homeScore, awayScore) {
  if (!Number.isFinite(homeScore) || !Number.isFinite(awayScore)) return;
  const { at, start, length } = gameSeconds(entry, period, clock);
  // With no basket since, the clock has still moved on.
  if (flow.home.at(-1) === homeScore && flow.away.at(-1) === awayScore && at <= flow.t.at(-1)) return;
  if (!flow.periods.some((item) => item.start === start)) flow.periods.push({ label: period <= 4 ? `Q${period}` : `OT${period - 4}`, start, end: start + length });
  flow.t.push(Math.max(at, flow.t.at(-1))); flow.home.push(homeScore); flow.away.push(awayScore);
  const margin = homeScore - awayScore;
  flow.largestLead.home = Math.max(flow.largestLead.home, margin);
  flow.largestLead.away = Math.max(flow.largestLead.away, -margin);
}

/**
 * What each player and side had done after these plays, in the names ESPN's
 * box score uses. Every line of the play-by-play names who it was: the shooter,
 * then the passer; the one who lost the ball, then the one who took it.
 */
function basketballCount(entry, plays, summary, until) {
  const players = new Map(), sideOf = new Map();
  const blank = () => ({ points: 0, fg: [0, 0], three: [0, 0], free: [0, 0], offensive: 0, defensive: 0, assists: 0, steals: 0, blocks: 0, turnovers: 0, fouls: 0, plus: 0, seconds: 0 });
  const onCourt = new Set();
  for (const group of summary.boxscore.players) for (const athlete of group.statistics[0].athletes) {
    const id = String(athlete.athlete.id);
    players.set(id, blank());
    sideOf.set(id, String(group.team.id));
    if (athlete.starter) onCourt.add(id);
  }
  let since = 0;
  const pass = (to) => { for (const id of onCourt) players.get(id).seconds += to - since; since = to; };
  for (const play of plays) {
    const [first, second] = (play.participants ?? []).map((participant) => players.get(String(participant.athlete?.id)));
    const type = clean(play.type?.text), text = clean(play.text);
    pass(gameSeconds(entry, play.period.number, play.clock.displayValue).at);
    if (type === "Substitution") {
      const [on, off] = play.participants.map((participant) => String(participant.athlete.id));
      onCourt.delete(off); onCourt.add(on);
      continue;
    }
    if (play.scoringPlay) for (const id of onCourt) players.get(id).plus += sideOf.get(id) === String(play.team.id) ? play.scoreValue : -play.scoreValue;
    if (!first) continue;
    if (play.shootingPlay) {
      const made = play.scoringPlay ? 1 : 0;
      for (const kind of /free throw/i.test(type) ? ["free"] : play.pointsAttempted === 3 ? ["fg", "three"] : ["fg"]) { first[kind][0] += made; first[kind][1] += 1; }
      if (made) first.points += play.scoreValue;
      if (made && second && /assists\)$/.test(text)) second.assists += 1;
      // "Jonquel Jones blocks Jackie Young's driving layup" still lists the shooter first.
      if (/ blocks /.test(text) && second) second.blocks += 1;
    } else if (/rebound/i.test(type)) first[/offensive/i.test(type) ? "offensive" : "defensive"] += 1;
    else if (/turnover/i.test(`${type} ${text}`)) { first.turnovers += 1; if (second && /steals\)/.test(text)) second.steals += 1; }
    else if (/foul/i.test(type) && !/technical/i.test(type)) first.fouls += 1;
  }
  if (until != null) pass(until);
  const team = (id) => {
    const own = [...players].filter(([player]) => sideOf.get(player) === id).map(([, row]) => row);
    const sum = (pick) => own.reduce((total, row) => total + pick(row), 0);
    const of = (kind) => [sum((row) => row[kind][0]), sum((row) => row[kind][1])];
    const percent = ([made, tried]) => String(tried ? Math.round((made / tried) * 100) : 0);
    const fg = of("fg"), three = of("three"), free = of("free");
    return {
      "fieldGoalsMade-fieldGoalsAttempted": fg.join("-"), fieldGoalPct: percent(fg),
      "threePointFieldGoalsMade-threePointFieldGoalsAttempted": three.join("-"), threePointFieldGoalPct: percent(three),
      "freeThrowsMade-freeThrowsAttempted": free.join("-"), freeThrowPct: percent(free),
      totalRebounds: String(sum((row) => row.offensive + row.defensive)), offensiveRebounds: String(sum((row) => row.offensive)), defensiveRebounds: String(sum((row) => row.defensive)),
      assists: String(sum((row) => row.assists)), steals: String(sum((row) => row.steals)), blocks: String(sum((row) => row.blocks)), totalTurnovers: String(sum((row) => row.turnovers)), fouls: String(sum((row) => row.fouls)),
    };
  };
  return { players, team };
}

/**
 * A finished game as it stood at `freeze`, in the shape of ESPN's own summary,
 * so the rest of the page is built the same way. The recount has to reproduce
 * ESPN's final team figures first; if it cannot, the pack is not written.
 */
function basketballAt(entry, summary) {
  const { period, clock } = entry.freeze;
  const until = gameSeconds(entry, period, clock).at;
  const final = basketballCount(entry, summary.plays, summary);
  for (const { team, statistics } of summary.boxscore.teams) {
    const mine = final.team(String(team.id));
    for (const { name, displayValue } of statistics) if (mine[name] != null && mine[name] !== displayValue) throw new Error(`${entry.id}: ${team.abbreviation} ${name} recounts to ${mine[name]}, ESPN has ${displayValue}`);
  }
  const plays = summary.plays.filter((play) => gameSeconds(entry, play.period.number, play.clock.displayValue).at <= until);
  const { players, team } = basketballCount(entry, plays, summary, until);
  const last = plays.at(-1);
  const [competition] = summary.header.competitions;
  const scoreAt = (side, number) => { const played = plays.filter((play) => play.period.number <= number).at(-1); return played?.[`${side}Score`] ?? 0; };
  const values = (row) => ({
    MIN: String(Math.round(row.seconds / 60)), PTS: String(row.points), FG: row.fg.join("-"), "3PT": row.three.join("-"), FT: row.free.join("-"), REB: String(row.offensive + row.defensive),
    AST: String(row.assists), TO: String(row.turnovers), STL: String(row.steals), BLK: String(row.blocks), "+/-": row.plus > 0 ? `+${row.plus}` : String(row.plus),
  });
  const best = (id, name, pick) => {
    const [athlete] = summary.boxscore.players.find((group) => String(group.team.id) === id).statistics[0].athletes.slice().sort((a, b) => pick(players.get(String(b.athlete.id))) - pick(players.get(String(a.athlete.id))));
    return { name, displayName: name, leaders: [{ displayValue: String(pick(players.get(String(athlete.athlete.id)))), athlete: athlete.athlete }] };
  };
  return {
    ...summary,
    plays,
    winprobability: undefined,
    standings: undefined,
    header: { ...summary.header, competitions: [{
      ...competition,
      status: { period, displayClock: clock, type: { state: "in", detail: `${clock} - ${ordinal(period)} Quarter` } },
      competitors: competition.competitors.map((competitor) => ({
        ...competitor, winner: false, score: String(last[`${competitor.homeAway}Score`]),
        linescores: Array.from({ length: period }, (_, index) => ({ displayValue: String(scoreAt(competitor.homeAway, index + 1) - (index ? scoreAt(competitor.homeAway, index) : 0)) })),
      })),
    }] },
    leaders: summary.boxscore.players.map((group) => ({ team: group.team, leaders: [best(String(group.team.id), "Points", (row) => row.points), best(String(group.team.id), "Assists", (row) => row.assists), best(String(group.team.id), "Rebounds", (row) => row.offensive + row.defensive)] })),
    boxscore: {
      teams: summary.boxscore.teams.map((row) => ({ ...row, statistics: Object.entries(team(String(row.team.id))).map(([name, displayValue]) => ({ name, displayValue })) })),
      players: summary.boxscore.players.map((group) => ({ ...group, statistics: group.statistics.map((block) => ({
        ...block,
        athletes: block.athletes.map((athlete) => {
          const row = players.get(String(athlete.athlete.id)), told = values(row);
          return { ...athlete, didNotPlay: row.seconds === 0, stats: row.seconds === 0 ? [] : block.labels.map((label) => told[label] ?? "—") };
        }),
      })) })),
    },
  };
}

/** A season that is over has no preview on ESPN, so its averages and best players are read from each side's season. */
async function basketballSeason(entry, summary, teams) {
  const league = entry.path.split("/")[1], year = summary.header.season.year;
  const core = `https://sports.core.api.espn.com/v2/sports/basketball/leagues/${league}/seasons/${year}/types/2/teams`;
  const read = async (team) => {
    const [season, about, best] = await Promise.all([
      getJson(`${site}/${entry.path}/teams/${team.id}/statistics?season=${year}`), getJson(`${site}/${entry.path}/teams/${team.id}`), getJson(`${core}/${team.id}/leaders`),
    ]);
    const averages = Object.fromEntries((season.results?.stats?.categories ?? []).flatMap((group) => group.stats.map((stat) => [stat.name, stat.displayValue])));
    const against = (about.team?.record?.items ?? []).flatMap((item) => item.stats ?? []).find((stat) => stat.name === "avgPointsAgainst")?.value;
    const leaders = await Promise.all([["pointsPerGame", "Points"], ["assistsPerGame", "Assists"], ["reboundsPerGame", "Rebounds"]].map(async ([name, displayName]) => {
      const top = best.categories?.find((category) => category.name === name)?.leaders?.[0];
      return top ? { displayName, leaders: [{ displayValue: Number(top.value).toFixed(1), athlete: await getJson(top.athlete.$ref.replace("http:", "https:")) }] } : undefined;
    }));
    return {
      stats: { ...averages, avgPointsAgainst: against == null ? undefined : Number(against).toFixed(1), fieldGoalPct: String(Math.round(num(averages.fieldGoalPct))), threePointFieldGoalPct: String(Math.round(num(averages.threePointFieldGoalPct))) },
      leaders: { team: { id: team.id }, leaders: leaders.filter(Boolean) },
    };
  };
  const [home, away] = await Promise.all([read(teams.home), read(teams.away)]);
  const statistics = (side) => Object.entries(side.stats).filter(([, value]) => value != null).map(([name, displayValue]) => ({ name, displayValue }));
  return { ...summary, injuries: undefined, predictor: undefined, seasonseries: undefined, leaders: [home.leaders, away.leaders], boxscore: { teams: [{ team: { id: teams.home.id }, statistics: statistics(home) }, { team: { id: teams.away.id }, statistics: statistics(away) }] } };
}

/** Each side's last five completed games before this one, from its ESPN schedule. */
async function basketballForm(entry, summary, home, away) {
  const before = Date.parse(summary.header.competitions[0].date);
  const year = summary.header.season?.year;
  const results = async (team) => {
    const events = [];
    for (const type of [2, 3]) {
      const schedule = await getJson(`${site}/${entry.path}/teams/${team.id}/schedule?season=${year}&seasontype=${type}`).catch(() => undefined);
      events.push(...(schedule?.events ?? []));
    }
    return events
      .filter((event) => event.competitions?.[0]?.status?.type?.completed && Date.parse(event.date) < before)
      .sort((a, b) => Date.parse(b.date) - Date.parse(a.date))
      .slice(0, 5)
      .map((event) => {
        const sides = event.competitions[0].competitors;
        const own = sides.find((competitor) => String(competitor.id) === team.id), other = sides.find((competitor) => String(competitor.id) !== team.id);
        const mine = Number(own?.score?.value ?? own?.score), theirs = Number(other?.score?.value ?? other?.score);
        return {
          result: own?.winner ? "W" : mine === theirs ? "D" : "L",
          score: `${mine}-${theirs}`,
          opponent: other?.team?.abbreviation ?? "—",
          opponentName: other?.team?.displayName ?? "",
          venue: own?.homeAway === "home" ? "home" : "away",
          date: event.date,
          ...(event.seasonType?.name ? { competition: event.seasonType.name } : {}),
        };
      });
  };
  const guide = { home: await results(home), away: await results(away) };
  return guide.home.length || guide.away.length ? guide : undefined;
}

/** Every team figure ESPN publishes for the game, grouped. */
function basketballStatGroups(hs, as) {
  const row = (label, name, suffix = "") => (hs[name] == null || as[name] == null ? undefined : { label, home: `${hs[name]}${suffix}`, away: `${as[name]}${suffix}`, homeValue: num(hs[name]) || 0, awayValue: num(as[name]) || 0 });
  const made = (label, name) => {
    const h = hs[name], a = as[name];
    if (h == null || a == null) return undefined;
    return { label, home: h, away: a, homeValue: num(String(h).split("-")[0]) || 0, awayValue: num(String(a).split("-")[0]) || 0 };
  };
  return [
    { title: "Top stats", stats: [row("Field goal %", "fieldGoalPct", "%"), row("3-point %", "threePointFieldGoalPct", "%"), row("Rebounds", "totalRebounds"), row("Assists", "assists")].filter(Boolean) },
    { title: "Shooting", stats: [made("Field goals", "fieldGoalsMade-fieldGoalsAttempted"), made("3-pointers", "threePointFieldGoalsMade-threePointFieldGoalsAttempted"), made("Free throws", "freeThrowsMade-freeThrowsAttempted"), row("Free throw %", "freeThrowPct", "%")].filter(Boolean) },
    { title: "Rebounding", stats: [row("Offensive rebounds", "offensiveRebounds"), row("Defensive rebounds", "defensiveRebounds")].filter(Boolean) },
    { title: "Ball control", stats: [row("Turnovers", "totalTurnovers"), row("Points off turnovers", "turnoverPoints"), row("Steals", "steals"), row("Blocks", "blocks")].filter(Boolean) },
    { title: "Scoring", stats: [row("Points in the paint", "pointsInPaint"), row("Fast break points", "fastBreakPoints"), row("Largest lead", "largestLead")].filter(Boolean) },
    { title: "Fouls", stats: [row("Fouls", "fouls"), row("Technical fouls", "totalTechnicalFouls"), row("Flagrant fouls", "flagrantFouls")].filter(Boolean) },
  ].filter((group) => group.stats.length);
}

/**
 * A kept live snapshot keeps its moment, but gains what can be added without
 * moving it: the game flow, rebuilt from its own score race, and the form and
 * season series from before the game. Today's standings would count the
 * result, so it gets no table.
 */
async function refreshKeptBasketball(file, entry, summary) {
  const pack = JSON.parse(readFileSync(file, "utf8"));
  const trace = pack.scoreboard.trace;
  if (trace?.ticks?.length) {
    const plays = trace.ticks.map((tick, index) => {
      const [, period, clock] = tick.match(/Q(\d+)\s+(\S+)/) ?? [];
      return { period: { number: Number(period) || 1 }, clock: { displayValue: clock }, scoringPlay: true, homeScore: trace.home[index], awayScore: trace.away[index] };
    });
    pack.scoreboard.flow = basketballFlow(entry, plays);
    // "2:33 - 3rd Quarter"
    const [, clock, period] = String(pack.source.liveStatus ?? "").match(/^(\S+)\s*-\s*(\d+)/) ?? [];
    if (clock && period) closeLiveFlow(entry, pack.scoreboard.flow, Number(period), clock, Number(pack.homeScore), Number(pack.awayScore));
  }
  const home = { id: pack.home.id }, away = { id: pack.away.id };
  const form = await basketballForm(entry, summary, home, away);
  if (form) pack.scoreboard.form = form;
  const series = headToHead(summary, home, away, entry);
  if (series) pack.scoreboard.headToHead = series;
  writeFileSync(file, `${JSON.stringify(pack, null, 1)}
`);
}

async function basketball(entry, played) {
  const summary = entry.freeze ? basketballAt(entry, played) : played;
  const teams = teamsFrom(summary, entry);
  const { home, away } = teams;
  const pack = base(entry, teams, summary);
  const status = summary.header.competitions[0].status;
  const sideOfId = (id) => (String(id) === home.id ? "home" : String(id) === away.id ? "away" : undefined);

  if (entry.state === "scheduled") {
    basketballPreview(entry, status.type.state === "post" ? await basketballSeason(entry, summary, teams) : summary, pack);
    const form = await basketballForm(entry, summary, home, away);
    if (form) pack.scoreboard.form = form;
    const table = tableExcerpt(summary, home, away, "basketball");
    if (table) pack.scoreboard.table = { ...table, asOf: pack.source.fetchedAt };
    return pack;
  }

  if (entry.liveSnapshot && status.type.state !== "in") throw new Error(`${entry.id}: expected a game in progress, ESPN reports "${status.type.detail}"`);
  if (entry.state === "finished" && status.type.state !== "post") throw new Error(`${entry.id}: not final yet (${status.type.detail})`);
  pack.homeScore = Number(home.score);
  pack.awayScore = Number(away.score);
  if (entry.state === "live") {
    const [m, s] = String(status.displayClock ?? "0").split(":").map(Number);
    const remaining = Number.isFinite(s) ? m + s / 60 : Number(status.displayClock) / 60 || 0;
    pack.liveMinute = Math.round(Math.min(status.period, 4) * (entry.leagueId === "wnba" ? 10 : 12) - remaining + Math.max(0, status.period - 4) * 5);
    pack.source.liveStatus = status.type.detail;
  } else {
    const winner = pack.homeScore > pack.awayScore ? home : away;
    pack.resultLine = `${winner.name} won ${Math.max(pack.homeScore, pack.awayScore)}-${Math.min(pack.homeScore, pack.awayScore)}`;
  }

  const teamStats = (team) => Object.fromEntries((summary.boxscore.teams.find((candidate) => String(candidate.team.id) === team.id)?.statistics ?? []).map((stat) => [stat.name, stat.displayValue]));
  const hs = teamStats(home), as = teamStats(away);
  const pick = [["fieldGoalPct", "FIELD GOAL %", "%"], ["threePointFieldGoalPct", "3PT %", "%"], ["freeThrowPct", "FREE THROW %", "%"], ["totalRebounds", "REBOUNDS"], ["assists", "ASSISTS"], ["steals", "STEALS"], ["blocks", "BLOCKS"], ["totalTurnovers", "TURNOVERS"], ["pointsInPaint", "POINTS IN PAINT"], ["fastBreakPoints", "FAST BREAK POINTS"], ["largestLead", "LARGEST LEAD"]];
  pack.scoreboard.stats = pick.filter(([name]) => hs[name] != null && as[name] != null).map(([name, label, suffix = ""]) => ({ label, home: `${hs[name]}${suffix}`, away: `${as[name]}${suffix}`, homeValue: num(hs[name]) || 0, awayValue: num(as[name]) || 0 }));
  pack.scoreboard.intel.facts.push({ label: "FIELD GOALS", value: `${hs["fieldGoalsMade-fieldGoalsAttempted"] ?? "—"} - ${as["fieldGoalsMade-fieldGoalsAttempted"] ?? "—"}` });

  const periods = Math.max(home.linescores.length, away.linescores.length);
  pack.scoreboard.scoreRows = Array.from({ length: periods }, (_, index) => ({ label: index < 4 ? `Q${index + 1}` : `OT${index - 3}`, home: String(home.linescores[index]?.displayValue ?? home.linescores[index]?.value ?? "—"), away: String(away.linescores[index]?.displayValue ?? away.linescores[index]?.value ?? "—") }));

  const athletes = new Map();
  for (const group of summary.boxscore.players ?? []) for (const block of group.statistics ?? []) for (const athlete of block.athletes ?? []) athletes.set(String(athlete.athlete.id), athlete.athlete.displayName);
  const plays = summary.plays ?? [];
  const scoring = plays.filter((play) => play.scoringPlay);
  const label = (play) => `Q${play.period.number} ${play.clock.displayValue}`;
  pack.scoreboard.trace = {
    title: "SCORE RACE",
    unit: "POINTS",
    ticks: scoring.map(label),
    home: scoring.map((play) => play.homeScore),
    away: scoring.map((play) => play.awayScore),
    markers: [],
  };
  // Lead changes become the timeline and the chart's markers.
  const timeline = [];
  let leader = 0;
  scoring.forEach((play, index) => {
    const now = Math.sign(play.homeScore - play.awayScore);
    if (now !== 0 && now !== leader) {
      const side = now > 0 ? "home" : "away";
      const scorer = athletes.get(String(play.participants?.[0]?.athlete?.id)) ?? "";
      timeline.push({ minute: label(play), side, type: "score", player: `${play.homeScore}-${play.awayScore}`, secondary: clean(play.text) || scorer });
      pack.scoreboard.trace.markers.push({ index, label: `${side === "home" ? home.shortName : away.shortName} lead ${play.homeScore}-${play.awayScore}`, side });
    }
    if (now !== 0) leader = now;
  });
  if (pack.scoreboard.trace.markers.length) pack.scoreboard.trace.markers.at(-1).decisive = true;
  pack.scoreboard.timeline = timeline;
  // A finished game keeps the whole play-by-play; a live one its scoring run.
  const told = entry.state === "finished" ? plays.filter((play) => clean(play.text)) : plays.filter((play) => play.scoringPlay || /end of/i.test(play.type?.text ?? "") || /end of/i.test(play.text ?? ""));
  pack.scoreboard.commentary = told.map((play) => ({ minute: label(play), text: clean(play.text) + (play.scoringPlay ? ` (${home.shortName} ${play.homeScore}-${play.awayScore} ${away.shortName})` : ""), ...(play.scoringPlay ? { kind: "score" } : {}), ...(sideOfId(play.team?.id) ? { side: sideOfId(play.team.id) } : {}) }));

  pack.scoreboard.leaders = (summary.leaders ?? []).flatMap((group) => (group.leaders ?? []).map((category) => {
    const top = category.leaders?.[0];
    return top ? { name: top.athlete?.displayName ?? "—", side: sideOfId(group.team?.id) ?? "home", line: String(top.displayValue), note: String(category.displayName ?? category.name).toUpperCase() } : undefined;
  }).filter(Boolean));

  const columns = ["MIN", "PTS", "FG", "3PT", "FT", "REB", "AST", "TO", "STL", "BLK", "+/-"];
  pack.scoreboard.boxScore = {
    columns,
    rows: (summary.boxscore.players ?? []).flatMap((group) => {
      const block = group.statistics?.[0];
      if (!block) return [];
      const at = columns.map((column) => block.labels.indexOf(column));
      return block.athletes.map((athlete) => ({
        name: athlete.athlete.displayName,
        side: sideOfId(group.team.id) ?? "home",
        values: athlete.didNotPlay || !athlete.stats?.length ? columns.map((_, index) => (index === 0 ? "DNP" : "—")) : at.map((index) => (index >= 0 ? String(athlete.stats[index]) : "—")),
      }));
    }),
  };
  const lineup = (team) => {
    const block = (summary.boxscore.players ?? []).find((group) => String(group.team.id) === team.id)?.statistics?.[0];
    const player = (athlete) => ({ playerId: String(athlete.athlete.id), name: athlete.athlete.displayName, shortName: athlete.athlete.shortName, number: Number(athlete.athlete.jersey) || 0, role: athlete.athlete.position?.abbreviation ?? "—" });
    return { formation: "STARTING 5", confirmed: true, players: (block?.athletes ?? []).filter((athlete) => athlete.starter).map(player), substitutes: (block?.athletes ?? []).filter((athlete) => !athlete.starter).map((athlete) => ({ ...player(athlete), ...(athlete.didNotPlay ? { role: "DNP" } : {}) })) };
  };
  pack.scoreboard.homeLineup = lineup(home);
  pack.scoreboard.awayLineup = lineup(away);

  pack.scoreboard.flow = basketballFlow(entry, plays);
  if (entry.state === "live") closeLiveFlow(entry, pack.scoreboard.flow, status.period, status.displayClock, pack.homeScore, pack.awayScore);
  pack.scoreboard.statGroups = basketballStatGroups(hs, as);
  pack.scoreboard.topStats = pack.scoreboard.statGroups[0]?.title === "Top stats" ? pack.scoreboard.statGroups[0].stats : [];
  const form = await basketballForm(entry, summary, home, away);
  if (form) pack.scoreboard.form = form;
  const series = headToHead(summary, home, away, entry);
  if (series) pack.scoreboard.headToHead = series;
  const table = tableExcerpt(summary, home, away, "basketball");
  if (table) pack.scoreboard.table = { ...table, asOf: pack.source.fetchedAt };

  pack.scoreboard.basketballShots = plays.filter((play) => play.shootingPlay && play.coordinate && play.coordinate.x >= 0 && play.coordinate.y >= -5 && play.coordinate.y <= 47 && !/free throw/i.test(play.type?.text ?? "")).map((play) => ({
    id: String(play.id),
    period: play.period.number,
    clock: play.clock.displayValue,
    side: sideOfId(play.team?.id) ?? "home",
    player: athletes.get(String(play.participants?.[0]?.athlete?.id)) ?? "Unknown player",
    text: clean(play.text),
    made: Boolean(play.scoringPlay),
    points: /three point|3-pt|3pt/i.test(`${play.type?.text} ${play.text}`) || play.pointsAttempted === 3 ? 3 : 2,
    x: play.coordinate.x,
    y: play.coordinate.y,
  }));

  const probability = summary.winprobability?.at(-1)?.homeWinPercentage;
  const fg = pack.scoreboard.stats.find((item) => item.label === "FIELD GOAL %");
  if (entry.state === "live" && probability != null) {
    const homeFavoured = probability >= 0.5;
    pack.scoreboard.pulse = { value: `${Math.round((homeFavoured ? probability : 1 - probability) * 100)}%`, label: `${homeFavoured ? home.shortName : away.shortName} WIN CHANCE`, caption: "ESPN LIVE WIN PROBABILITY", side: homeFavoured ? "home" : "away", statusLabel: /halftime/i.test(status.type.detail) ? "HALFTIME" : `LIVE · ${status.period <= 4 ? `Q${status.period}` : `OT${status.period - 4}`} ${status.displayClock}`, delta: pack.homeScore - pack.awayScore, deltaSuffix: "MARGIN", subtitle: pack.scoreboard.intel.season, metrics: [{ label: "SCORE", value: `${pack.homeScore} - ${pack.awayScore}` }, { label: "PERIOD", value: status.type.detail }] };
  } else {
    const homeBetter = (fg?.homeValue ?? 0) >= (fg?.awayValue ?? 0);
    pack.scoreboard.pulse = { value: fg ? (homeBetter ? fg.home : fg.away) : "—", label: `${homeBetter ? home.shortName : away.shortName} SHOOTING`, caption: "FIELD GOAL %", side: homeBetter ? "home" : "away", statusLabel: "FULL TIME", subtitle: pack.scoreboard.intel.season, metrics: [{ label: "SCORE", value: `${pack.homeScore} - ${pack.awayScore}` }, { label: "MARGIN", value: `${Math.abs(pack.homeScore - pack.awayScore)} PTS` }] };
    pack.scoreboard.intel.resultNote = pack.resultLine;
  }
  return pack;
}

function basketballPreview(entry, summary, pack) {
  pack.scoreboard.preview = true;
  const { home, away } = pack.teams;
  const teamStats = (team) => Object.fromEntries((summary.boxscore?.teams?.find((candidate) => String(candidate.team.id) === team.id)?.statistics ?? []).map((stat) => [stat.name, stat.displayValue]));
  const hs = teamStats(home), as = teamStats(away);
  const pick = [["avgPoints", "POINTS PER GAME"], ["avgPointsAgainst", "POINTS ALLOWED"], ["fieldGoalPct", "FIELD GOAL %", "%"], ["threePointFieldGoalPct", "3PT %", "%"], ["avgRebounds", "REBOUNDS PER GAME"], ["avgAssists", "ASSISTS PER GAME"], ["avgSteals", "STEALS PER GAME"], ["avgBlocks", "BLOCKS PER GAME"]];
  pack.scoreboard.stats = pick.filter(([name]) => hs[name] != null && as[name] != null).map(([name, label, suffix = ""]) => ({ label, home: `${hs[name]}${suffix}`, away: `${as[name]}${suffix}`, homeValue: num(hs[name]) || 0, awayValue: num(as[name]) || 0 }));
  pack.scoreboard.scoreRows = pack.scoreboard.stats.slice(0, 3).map((item) => ({ label: item.label, home: item.home, away: item.away }));
  pack.scoreboard.leaders = (summary.leaders ?? []).flatMap((group) => (group.leaders ?? []).map((category) => {
    const top = category.leaders?.[0];
    return top ? { name: top.athlete?.displayName ?? "—", side: String(group.team?.id) === home.id ? "home" : "away", line: String(top.displayValue), note: String(category.displayName ?? category.name).toUpperCase() } : undefined;
  }).filter(Boolean));
  const out = (team) => ((summary.injuries ?? []).find((group) => String(group.team?.id) === team.id)?.injuries ?? []).map((injury) => `${injury.athlete?.displayName} (${injury.status})`);
  for (const team of [home, away]) {
    const list = out(team);
    pack.scoreboard.intel.facts.push({ label: `${team.shortName} INJURIES`, value: list.length ? list.join(", ") : "None reported" });
  }
  pack.scoreboard.intel.facts.push({ label: "LAST 10", value: `${home.shortName} ${hs["Last Ten Games"] ?? "—"} // ${away.shortName} ${as["Last Ten Games"] ?? "—"}` });
  const series = summary.seasonseries?.[0];
  if (series) pack.scoreboard.intel.facts.push({ label: "SEASON SERIES", value: inCodes(entry, series.summary) });
  const projection = summary.predictor;
  const homeChance = num(projection?.homeTeam?.gameProjection), awayChance = num(projection?.awayTeam?.gameProjection);
  const homeFavoured = Number.isFinite(homeChance) ? homeChance >= awayChance : true;
  pack.scoreboard.pulse = {
    value: Number.isFinite(homeChance) ? `${Math.round(homeFavoured ? homeChance : awayChance)}%` : "—",
    label: `${homeFavoured ? home.shortName : away.shortName} WIN CHANCE`,
    caption: "ESPN BPI PROJECTION",
    side: homeFavoured ? "home" : "away",
    statusLabel: "PRE-MATCH",
    subtitle: pack.scoreboard.intel.season,
    metrics: [
      { label: "STREAK", value: `${hs.streak ?? "—"} - ${as.streak ?? "—"}` },
      { label: "SERIES", value: series ? inCodes(entry, series.summary) : "—" },
    ],
  };
  pack.scoreboard.homeLineup = { formation: "STARTING 5", confirmed: false, players: [], substitutes: [] };
  pack.scoreboard.awayLineup = { formation: "STARTING 5", confirmed: false, players: [], substitutes: [] };
  pack.scoreboard.timeline = [];
  pack.scoreboard.commentary = [];
  return pack;
}

/* ---- cricket -------------------------------------------------------------- */

const oversOf = (balls) => `${Math.floor(balls / 6)}.${balls % 6}`;
const shortOvers = (balls) => (balls % 6 === 0 ? String(balls / 6) : oversOf(balls));

function dismissalText(ball) {
  const text = clean(ball.dismissal?.text);
  const match = text.match(/\b((?:c & b|c(?! &)|st|lbw|run out|hit wicket|b|retired|obstructing)\b.*?)\s+\d+\s+\(/);
  if (match) return match[1].trim();
  const bowler = ball.dismissal?.bowler?.athlete?.displayName;
  const fielder = ball.dismissal?.fielder?.athlete?.displayName;
  switch (ball.dismissal?.type) {
    case "caught": return fielder ? `c ${fielder} b ${bowler}` : `c & b ${bowler}`;
    case "bowled": return `b ${bowler}`;
    case "lbw": return `lbw b ${bowler}`;
    case "stumped": return `st ${fielder} b ${bowler}`;
    case "run out": return fielder ? `run out (${fielder})` : "run out";
    default: return ball.dismissal?.type ?? "out";
  }
}

function cricketInnings(balls, battingTeam) {
  const batters = new Map(), bowlers = new Map();
  let last;
  const batter = (side) => {
    if (!side?.athlete) return;
    const id = String(side.athlete.id);
    const row = batters.get(id) ?? { id, name: side.athlete.displayName, runs: 0, balls: 0, fours: 0, sixes: 0 };
    row.runs = side.totalRuns ?? row.runs; row.balls = side.faced ?? row.balls; row.fours = side.fours ?? row.fours; row.sixes = side.sixes ?? row.sixes;
    batters.set(id, row);
  };
  let dots = 0, fours = 0, sixes = 0, extras = 0;
  for (const ball of balls) {
    batter(ball.batsman); batter(ball.otherBatsman);
    for (const side of [ball.bowler, ball.otherBowler]) {
      if (!side?.athlete) continue;
      const id = String(side.athlete.id);
      const row = bowlers.get(id) ?? { id, name: side.athlete.displayName };
      if (side === ball.bowler || !bowlers.has(id)) Object.assign(row, { overs: String(side.overs ?? 0), maidens: side.maidens ?? 0, runs: side.conceded ?? 0, wickets: side.wickets ?? 0 });
      bowlers.set(id, row);
    }
    if (ball.dismissal?.dismissal) {
      const out = batters.get(String(ball.dismissal.batsman?.athlete?.id ?? ball.batsman?.athlete?.id));
      if (out) out.dismissal = dismissalText(ball);
    }
    const kind = ball.playType?.description ?? "";
    if (kind === "four") fours += 1;
    if (kind === "six") sixes += 1;
    if ((ball.scoreValue ?? 0) === 0 && !/wide|no ball/i.test(kind)) dots += 1;
    // The ball's innings extras fields are that delivery's own, not running totals.
    extras += (ball.innings?.byes ?? 0) + (ball.innings?.legByes ?? 0) + (ball.innings?.wides ?? 0) + (ball.innings?.noBalls ?? 0);
    last = ball;
  }
  const innings = last?.innings ?? {};
  return {
    team: battingTeam,
    runs: innings.runs ?? 0,
    wickets: innings.wickets ?? 0,
    balls: innings.balls ?? 0,
    target: innings.target || undefined,
    extras,
    batting: [...batters.values()],
    bowling: [...bowlers.values()].filter((row) => row.overs !== "0"),
    fours, sixes, dots,
  };
}

/**
 * Each side's batting and bowling, grouped. A side bowls in the other's innings,
 * so its wickets taken are the other side's wickets lost.
 */
function cricketStatGroups(inningsList) {
  const of = (side) => inningsList.find((innings) => innings.side === side);
  const other = (side) => of(side === "home" ? "away" : "home");
  const row = (label, pick, format = (value) => String(value)) => {
    const h = pick("home"), a = pick("away");
    if (h == null || a == null) return undefined;
    return { label, home: format(h), away: format(a), homeValue: Number(h) || 0, awayValue: Number(a) || 0 };
  };
  const bat = (pick) => (side) => (of(side) ? pick(of(side)) : undefined);
  const bowl = (pick) => (side) => (other(side) ? pick(other(side)) : undefined);
  const rate = (innings) => (innings.runs / Math.max(1, innings.balls / 6)).toFixed(2);
  const boundaryShare = (innings) => (innings.runs ? Math.round(((innings.fours * 4 + innings.sixes * 6) / innings.runs) * 100) : 0);
  const maidens = (innings) => innings.bowling.reduce((sum, bowler) => sum + (Number(bowler.maidens) || 0), 0);
  return [
    { title: "Top stats", stats: [row("Run rate", bat(rate)), row("Fours", bat((innings) => innings.fours)), row("Sixes", bat((innings) => innings.sixes)), row("Dot balls faced", bat((innings) => innings.dots))].filter(Boolean) },
    { title: "Batting", stats: [row("Runs", bat((innings) => innings.runs)), row("Wickets lost", bat((innings) => innings.wickets)), row("Runs in boundaries", bat(boundaryShare), (value) => `${value}%`), row("Extras received", bat((innings) => innings.extras))].filter(Boolean) },
    { title: "Bowling", stats: [row("Wickets taken", bowl((innings) => innings.wickets)), row("Economy rate", bowl(rate)), row("Maidens", bowl(maidens)), row("Extras conceded", bowl((innings) => innings.extras))].filter(Boolean) },
  ].filter((group) => group.stats.length);
}

async function cricket(entry, summary) {
  const teams = teamsFrom(summary, entry);
  const { home, away } = teams;
  const pack = base(entry, teams, summary);
  const comp = summary.header.competitions[0];
  const toss = (summary.notes ?? []).find((note) => note.type === "toss")?.text;
  if (toss) pack.scoreboard.intel.facts.push({ label: "TOSS", value: clean(toss).replace(/\s+,/g, ",") });
  pack.scoreboard.intel.facts.push({ label: "FORMAT", value: comp.class?.generalClassCard ?? "T20" });
  if (comp.description) pack.scoreboard.intel.competition = `${pack.scoreboard.intel.competition} // ${comp.description}`;

  if (entry.state === "scheduled") return cricketPreview(entry, summary, pack);

  // ESPN answers this feed with an error above a few hundred balls a page.
  const feedUrl = `${site}/${entry.path}/playbyplay?event=${entry.event}&limit=300`;
  const feed = await getJson(feedUrl);
  const items = [...(feed.commentary?.items ?? [])];
  for (let page = 2; page <= (feed.commentary?.pageCount ?? 1); page += 1) items.push(...((await getJson(`${feedUrl}&page=${page}`)).commentary?.items ?? []));
  let balls = items.sort((a, b) => a.period - b.period || a.sequence - b.sequence);
  if (entry.freeze) balls = balls.filter((ball) => ball.period < entry.freeze.innings || (ball.period === entry.freeze.innings && (ball.innings?.balls ?? 0) <= entry.freeze.balls));
  // Trim to the last legal ball of the freeze point (extras after it belong to the next ball).
  if (entry.freeze) {
    const lastLegal = balls.findIndex((ball) => ball.period === entry.freeze.innings && ball.innings?.balls === entry.freeze.balls);
    balls = balls.slice(0, lastLegal + 1);
  }
  const sideOfTeam = (id) => (String(id) === home.id ? "home" : "away");
  const inningsList = [1, 2].map((number) => {
    const set = balls.filter((ball) => ball.period === number);
    return set.length ? { number, teamId: String(set[0].team.id), side: sideOfTeam(set[0].team.id), set, ...cricketInnings(set, set[0].team.displayName) } : undefined;
  }).filter(Boolean);

  if (!entry.freeze) {
    for (const innings of inningsList) {
      const competitor = innings.side === "home" ? home : away;
      const line = competitor.linescores.find((score) => score.period === innings.number);
      if (line && (line.runs !== innings.runs || line.wickets !== innings.wickets)) throw new Error(`${entry.id}: innings ${innings.number} rebuilt as ${innings.runs}/${innings.wickets}, ESPN has ${line.runs}/${line.wickets}`);
    }
  }
  const score = (innings) => `${innings.runs}/${innings.wickets}`;
  for (const innings of inningsList) pack[innings.side === "home" ? "homeScore" : "awayScore"] = innings.number === 2 || innings.balls < 120 ? `${score(innings)} (${shortOvers(innings.balls)}${innings.target ? `/20 ov, target ${innings.target}` : " ov"})` : `${score(innings)} (20 ov)`;
  const chase = inningsList.find((innings) => innings.number === 2);
  if (entry.state === "finished") pack.resultLine = comp.status?.summary ?? summary.header.competitions[0].status?.type?.detail;
  else if (chase) {
    pack.liveMinute = Math.floor(chase.balls / 6);
    pack.source.freezeNote = `${chase.team} ${score(chase)} after ${shortOvers(chase.balls)} overs`;
  }

  pack.scoreboard.innings = inningsList.map((innings) => ({
    team: innings.team,
    side: innings.side,
    score: score(innings),
    overs: `${shortOvers(innings.balls)} ov`,
    runRate: (innings.runs / Math.max(1, innings.balls / 6)).toFixed(2),
    topBat: (() => { const top = innings.batting.slice().sort((a, b) => b.runs - a.runs)[0]; return top ? `${top.name} ${top.runs} (${top.balls})` : "—"; })(),
    topBowl: (() => { const top = innings.bowling.slice().sort((a, b) => b.wickets - a.wickets || a.runs - b.runs)[0]; return top ? `${top.name} ${top.wickets}/${top.runs}` : "—"; })(),
    batting: innings.batting.map(({ name, dismissal, runs, balls: faced, fours, sixes }) => ({ name, ...(dismissal ? { dismissal } : {}), runs, balls: faced, fours, sixes })),
    bowling: innings.bowling.map(({ name, overs, maidens, runs, wickets }) => ({ name, overs, maidens, runs, wickets })),
    ...(innings.target ? { target: innings.target } : {}),
  }));
  pack.scoreboard.scoreRows = inningsList.map((innings) => ({ label: `${innings.number === 1 ? "1ST" : "2ND"} INNINGS`, home: innings.side === "home" ? `${score(innings)} (${shortOvers(innings.balls)})` : "—", away: innings.side === "away" ? `${score(innings)} (${shortOvers(innings.balls)})` : "—" }));
  const bySide = (side) => inningsList.find((innings) => innings.side === side);
  const teamStat = (label, pick, format = (value) => String(value)) => {
    const h = bySide("home"), a = bySide("away");
    return { label, home: h ? format(pick(h)) : "—", away: a ? format(pick(a)) : "—", homeValue: h ? Number(pick(h)) : 0, awayValue: a ? Number(pick(a)) : 0 };
  };
  pack.scoreboard.stats = [
    teamStat("RUNS", (innings) => innings.runs),
    teamStat("WICKETS LOST", (innings) => innings.wickets),
    teamStat("RUN RATE", (innings) => (innings.runs / Math.max(1, innings.balls / 6)).toFixed(2)),
    teamStat("FOURS", (innings) => innings.fours),
    teamStat("SIXES", (innings) => innings.sixes),
    teamStat("DOT BALLS", (innings) => innings.dots),
    teamStat("EXTRAS", (innings) => innings.extras),
  ];

  // Run race per over and run-rate per legal ball.
  const maxOvers = Math.max(...inningsList.map((innings) => Math.ceil(innings.balls / 6)), 1);
  const ticks = Array.from({ length: maxOvers }, (_, index) => String(index + 1));
  const runsAt = (innings, over) => innings?.set.filter((ball) => (ball.innings?.balls ?? 0) <= over * 6).at(-1)?.innings?.runs ?? 0;
  pack.scoreboard.trace = {
    title: "INNINGS RACE",
    unit: "RUNS",
    ticks,
    home: ticks.map((_, index) => runsAt(bySide("home"), index + 1)),
    away: ticks.map((_, index) => runsAt(bySide("away"), index + 1)),
    markers: inningsList.flatMap((innings) => innings.set.filter((ball) => ball.dismissal?.dismissal).map((ball) => ({ index: Math.max(0, Math.ceil((ball.innings?.balls ?? 1) / 6) - 1), label: `${innings.side === "home" ? home.shortName : away.shortName} wicket ${oversOf(ball.innings?.balls ?? 0)}`, side: innings.side }))),
  };
  pack.scoreboard.runRate = inningsList.map((innings) => ({
    innings: innings.number,
    teamId: innings.teamId,
    points: innings.set.filter((ball, index, all) => (ball.innings?.balls ?? 0) > 0 && all[index + 1]?.innings?.balls !== ball.innings?.balls).map((ball) => {
      const legal = ball.innings.balls, runs = ball.innings.runs;
      const kind = ball.playType?.description;
      return {
        over: Number((legal / 6).toFixed(3)),
        actual: Number((runs / (legal / 6)).toFixed(2)),
        ...(innings.target ? { required: Number((Math.max(0, innings.target - runs) / Math.max(1 / 6, (120 - legal) / 6)).toFixed(2)) } : {}),
        ...(kind === "four" ? { boundary: 4 } : kind === "six" ? { boundary: 6 } : {}),
        ...(ball.dismissal?.dismissal ? { wicket: true } : {}),
      };
    }),
  }));
  // The worm: runs after every legal ball, with each wicket on the ball it fell.
  const maxBalls = comp.class?.eventType === "ODI" || /one-day|odi/i.test(comp.class?.generalClassCard ?? "") ? 300 : 120;
  pack.scoreboard.worm = {
    maxBalls,
    innings: inningsList.map((innings) => {
      const legal = innings.set.filter((ball, index, all) => (ball.innings?.balls ?? 0) > 0 && all[index + 1]?.innings?.balls !== ball.innings?.balls);
      return {
        side: innings.side,
        team: innings.team,
        runs: legal.map((ball) => ball.innings.runs),
        wickets: innings.set.filter((ball) => ball.dismissal?.dismissal).map((ball) => ({
          ball: Math.max(1, ball.innings?.balls ?? 1),
          score: `${ball.innings?.runs}/${ball.innings?.wickets}`,
          player: ball.dismissal.batsman?.athlete?.displayName ?? "Wicket",
          over: oversOf(ball.innings?.balls ?? 0),
        })),
        ...(innings.target ? { target: innings.target } : {}),
      };
    }),
  };
  pack.scoreboard.statGroups = cricketStatGroups(inningsList);
  pack.scoreboard.topStats = pack.scoreboard.statGroups[0]?.stats ?? [];
  const table = entry.freeze ? undefined : tableExcerpt(summary, home, away, "cricket");
  if (table) pack.scoreboard.table = { ...table, asOf: pack.source.fetchedAt };

  const ballLine = (ball) => ({ marker: oversOf(ball.innings?.balls ?? 0).replace(/\.0$/, ".6"), text: `${clean(ball.shortText)} // ${clean(ball.text)}`.replace(/ \/\/ $/, ""), kind: ball.dismissal?.dismissal ? "wicket" : /four|six/.test(ball.playType?.description ?? "") ? "score" : "note", teamId: String(ball.team.id) });
  // A finished match keeps every ball; a live one the recent overs.
  const told = entry.state === "finished" ? balls : balls.slice(-60);
  pack.scoreboard.feed = (entry.state === "finished" ? balls : balls.slice(-36)).map((ball) => ({ ...ballLine(ball), marker: ball.over?.overs != null ? String(ball.over.overs) : ballLine(ball).marker }));
  pack.scoreboard.commentary = told.map((ball) => ({ minute: String(ball.over?.overs ?? ""), text: clean(ball.shortText) + (ball.text ? ` - ${clean(ball.text)}` : ""), ...(ball.team ? { side: sideOfTeam(ball.team.id) } : {}) }));
  pack.scoreboard.timeline = inningsList.flatMap((innings) => innings.set.filter((ball) => ball.dismissal?.dismissal).map((ball) => ({ minute: String(ball.over?.overs ?? ""), side: innings.side, type: "score", player: ball.dismissal.batsman?.athlete?.displayName ?? "Wicket", secondary: dismissalText(ball), label: "WICKET", scoreDisplay: `${ball.innings?.runs}/${ball.innings?.wickets}` })));

  const roster = (team) => (summary.rosters ?? []).find((entryRoster) => String(entryRoster.team?.id) === team.id)?.roster ?? [];
  const lineup = (team) => ({
    formation: "PLAYING XI",
    confirmed: true,
    players: roster(team).filter((player) => player.starter).map((player, index) => ({ playerId: String(player.athlete.id), name: player.athlete.displayName, shortName: player.athlete.shortName, number: index + 1, role: player.athlete.position?.abbreviation ?? player.athlete.position?.name ?? "—", captain: Boolean(player.captain) })),
    substitutes: roster(team).filter((player) => !player.starter).map((player) => ({ playerId: String(player.athlete.id), name: player.athlete.displayName, number: 0, role: player.athlete.position?.abbreviation ?? "SUB" })),
  });
  pack.scoreboard.homeLineup = lineup(home);
  pack.scoreboard.awayLineup = lineup(away);

  // Player dossiers: each man's batting and bowling, and the balls he was in.
  pack.scoreboard.players = [home, away].flatMap((team) => roster(team).filter((player) => player.starter).map((player) => {
    const id = String(player.athlete.id);
    const bat = inningsList.flatMap((innings) => innings.batting).find((row) => row.id === id);
    const bowl = inningsList.flatMap((innings) => innings.bowling).find((row) => row.id === id);
    const stats = [
      ...(bat ? [{ label: "RUNS", value: String(bat.runs) }, { label: "BALLS", value: String(bat.balls) }, { label: "FOURS", value: String(bat.fours) }, { label: "SIXES", value: String(bat.sixes) }, { label: "STRIKE RATE", value: bat.balls ? ((bat.runs / bat.balls) * 100).toFixed(1) : "—" }, { label: "DISMISSAL", value: bat.dismissal ?? "not out" }] : []),
      ...(bowl ? [{ label: "OVERS", value: bowl.overs }, { label: "WICKETS", value: String(bowl.wickets) }, { label: "RUNS CONCEDED", value: String(bowl.runs) }, { label: "ECONOMY", value: (bowl.runs / Math.max(1 / 6, (Math.floor(Number(bowl.overs)) * 6 + Math.round((Number(bowl.overs) % 1) * 10)) / 6)).toFixed(2) }] : []),
    ];
    const tape = balls.filter((ball) => String(ball.batsman?.athlete?.id) === id || String(ball.bowler?.athlete?.id) === id).slice(entry.state === "finished" ? 0 : -12).map((ball) => ({ marker: String(ball.over?.overs ?? ""), text: clean(ball.shortText), kind: ball.dismissal?.dismissal ? "wicket" : /four|six/.test(ball.playType?.description ?? "") ? "score" : "note" }));
    return { id, name: player.athlete.displayName, shortName: player.athlete.shortName, teamId: team.id, role: player.athlete.position?.name ?? "—", stats, inningsTape: tape };
  }));

  const current = chase ?? inningsList.at(-1);
  const rate = current ? current.runs / Math.max(1, current.balls / 6) : 0;
  const needed = chase?.target ? chase.target - chase.runs : undefined;
  pack.scoreboard.pulse = {
    value: current ? score(current) : "—",
    label: `${current?.side === "home" ? home.shortName : away.shortName} INNINGS`,
    caption: chase?.target ? (entry.state === "live" ? `NEED ${needed} FROM ${120 - chase.balls}` : `CHASING ${chase.target}`) : "FIRST INNINGS",
    side: current?.side ?? "home",
    statusLabel: entry.state === "live" ? `LIVE · ${shortOvers(current.balls)} OV` : "FULL TIME",
    delta: Math.round(rate * 100) / 100,
    deltaSuffix: "RUN RATE",
    deltaDecimals: 2,
    subtitle: pack.scoreboard.intel.season,
    metrics: [
      { label: "OVERS", value: current ? shortOvers(current.balls) : "—" },
      ...(chase?.target && entry.state === "live" ? [{ label: "REQUIRED RATE", value: (needed / Math.max(1 / 6, (120 - chase.balls) / 6)).toFixed(2), gold: true }] : [{ label: "RESULT", value: pack.resultLine ?? "—" }]),
    ],
  };
  pack.scoreboard.intel.resultNote = entry.state === "finished" ? pack.resultLine : `${chase?.team} need ${needed} from ${120 - (chase?.balls ?? 0)} balls`;
  return pack;
}

function cricketPreview(entry, summary, pack) {
  pack.scoreboard.preview = true;
  const { home, away } = pack.teams;
  const rows = [home, away].map((team) => {
    for (const child of summary.standings?.children ?? []) {
      const entries = child.standings?.entries ?? [];
      const index = entries.findIndex((candidate) => String(candidate.team?.id) === team.id);
      if (index >= 0) return { position: index + 1, stats: Object.fromEntries((entries[index].stats ?? []).map((stat) => [stat.name, stat])) };
    }
    return undefined;
  });
  const stat = (label, keys) => {
    const find = (row) => keys.map((key) => row?.stats[key]).find(Boolean);
    const h = find(rows[0]), a = find(rows[1]);
    return h && a ? { label, home: String(h.displayValue ?? h.value), away: String(a.displayValue ?? a.value), homeValue: Number(h.value) || 0, awayValue: Number(a.value) || 0 } : undefined;
  };
  pack.scoreboard.stats = [
    rows[0] && rows[1] ? { label: "TABLE POSITION", home: ordinal(rows[0].position), away: ordinal(rows[1].position), homeValue: 7 - rows[0].position, awayValue: 7 - rows[1].position } : undefined,
    stat("PLAYED", ["matchesPlayed", "gamesPlayed"]), stat("WON", ["matchesWon", "wins"]), stat("LOST", ["matchesLost", "losses"]), stat("POINTS", ["matchPoints", "points"]), stat("NET RUN RATE", ["netrr", "netRunRate"]),
  ].filter(Boolean);
  pack.scoreboard.scoreRows = pack.scoreboard.stats.slice(0, 3).map((item) => ({ label: item.label, home: item.home, away: item.away }));
  const table = tableExcerpt(summary, home, away, "cricket");
  if (table) pack.scoreboard.table = { ...table, asOf: pack.source.fetchedAt };
  const meetings = (summary.headToHeadGames?.[0]?.events ?? []).slice(0, 5);
  if (meetings.length) {
    // Results are from the perspective team's side: W for its wins, L for the other's.
    const perspective = String(summary.headToHeadGames[0].team?.id) === home.id ? "home" : "away";
    const won = meetings.filter((event) => event.gameResult === "W").length, lost = meetings.filter((event) => event.gameResult === "L").length;
    const [homeWins, awayWins] = perspective === "home" ? [won, lost] : [lost, won];
    pack.scoreboard.intel.facts.push({ label: "HEAD TO HEAD", value: `Last ${meetings.length}: ${home.shortName} ${homeWins} - ${awayWins} ${away.shortName}` });
  }
  const squad = (team) => (summary.squads ?? []).find((candidate) => String(candidate.team?.id) === team.id)?.athletes ?? [];
  const lineup = (team) => ({ formation: "SQUAD", confirmed: false, players: squad(team).map((athlete, index) => ({ name: athlete.displayName, shortName: athlete.shortName, number: index + 1, role: athlete.position?.abbreviation ?? (athlete.keeper ? "WK" : "—"), captain: Boolean(athlete.captain) })), substitutes: [] });
  pack.scoreboard.homeLineup = lineup(home);
  pack.scoreboard.awayLineup = lineup(away);
  const higher = rows[0] && rows[1] && rows[1].position < rows[0].position ? "away" : "home";
  const leaderRow = rows[higher === "home" ? 0 : 1];
  pack.scoreboard.pulse = {
    value: leaderRow ? ordinal(leaderRow.position) : "—",
    label: `${(higher === "home" ? home : away).shortName} IN THE TABLE`,
    caption: "LEAGUE POSITION",
    side: higher,
    statusLabel: "PRE-MATCH",
    subtitle: pack.scoreboard.intel.season,
    metrics: [
      { label: "POINTS", value: `${pack.scoreboard.stats.find((item) => item.label === "POINTS")?.home ?? "—"} - ${pack.scoreboard.stats.find((item) => item.label === "POINTS")?.away ?? "—"}` },
      { label: "VENUE", value: summary.gameInfo?.venue?.shortName ?? "—" },
    ],
  };
  pack.scoreboard.timeline = [];
  pack.scoreboard.commentary = [];
  return pack;
}

/* ---- tennis ---------------------------------------------------------------- */

/**
 * ESPN publishes no tennis summary, serve stats or point-by-point, so a tennis
 * pack is what the core API does carry: the set scores (with tiebreaks), the
 * whole draw (each player's road to the match), the athlete profile and the
 * season record. Serve and return figures stay out rather than invented.
 */
async function tennis(entry) {
  const core = `https://sports.core.api.espn.com/v2/sports/${entry.path.replace("/", "/leagues/")}`;
  const compUrl = `${core}/events/${entry.event}/competitions/${entry.competition}`;
  const [comp, event, competitorList] = await Promise.all([getJson(compUrl), getJson(`${core}/events/${entry.event}`), getJson(`${compUrl}/competitors`)]);
  const status = await getJson(comp.status.$ref);
  if (entry.state === "finished" && status.type?.state !== "post") throw new Error(`${entry.id}: not final yet (${status.type?.detail})`);
  const year = new Date(comp.date).getUTCFullYear();
  const competitors = await Promise.all(competitorList.items.slice().sort((a, b) => (a.order ?? 0) - (b.order ?? 0)).map(async (item) => {
    const [athlete, lines, season] = await Promise.all([
      getJson(item.athlete.$ref),
      getJson(item.linescores.$ref),
      getJson(`https://sports.core.api.espn.com/v2/sports/tennis/leagues/${entry.path.split("/")[1]}/seasons/${year}/types/2/athletes/${item.id}/statistics`).catch(() => undefined),
    ]);
    const seasonStats = Object.fromEntries((season?.splits?.categories ?? []).flatMap((category) => category.stats ?? []).map((stat) => [stat.name, stat]));
    return { id: String(item.id), winner: Boolean(item.winner), seed: item.tournamentSeed, athlete, sets: (lines.items ?? []).sort((a, b) => a.period - b.period), seasonStats };
  }));
  // The fixture lists the first-ordered player at home.
  const [home, away] = competitors;
  const surname = (player) => player.athlete.lastName ?? player.athlete.displayName.split(" ").at(-1);

  // The draw: one scoreboard call carries every match of the tournament.
  const board = await getJson(`${site}/${entry.path}/scoreboard?dates=${comp.date.slice(0, 10).replaceAll("-", "")}`);
  const draw = board.events?.find((candidate) => candidate.id === entry.event)?.groupings?.find((group) => group.grouping?.displayName === entry.draw)?.competitions ?? [];
  // "7-6(2)": a tiebreak set carries the loser's tiebreak points.
  const setLine = (mine, theirs) => mine.map((set, index) => {
    const other = theirs[index] ?? {};
    const tiebreak = set.tiebreak != null || other.tiebreak != null ? `(${Math.min(set.tiebreak ?? 0, other.tiebreak ?? 0)})` : "";
    return `${set.value}-${other.value ?? "?"}${tiebreak}`;
  }).join(" ");
  const road = (player) => draw
    .filter((match) => match.id !== entry.competition && match.date < comp.date && match.competitors.some((side) => String(side.id ?? side.athlete?.id) === player.id))
    .sort((a, b) => a.date.localeCompare(b.date))
    .map((match) => {
      const me = match.competitors.find((side) => String(side.id ?? side.athlete?.id) === player.id);
      const them = match.competitors.find((side) => side !== me);
      const mine = me.linescores ?? [], theirs = them?.linescores ?? [];
      const walkover = !mine.length;
      const setsWon = mine.filter((set, index) => set.value > (theirs[index]?.value ?? 0)).length;
      const setsLost = mine.length - setsWon;
      return {
        round: match.round?.displayName ?? "Round",
        date: match.date,
        opponent: them?.athlete?.displayName ?? "—",
        won: Boolean(me.winner),
        walkover,
        setsWon, setsLost,
        gamesWon: mine.reduce((sum, set) => sum + set.value, 0),
        gamesLost: theirs.reduce((sum, set) => sum + set.value, 0),
        tiebreaksWon: mine.filter((set, index) => set.tiebreak != null && set.value > (theirs[index]?.value ?? 0)).length,
        score: walkover ? "walkover" : `${setLine(mine, theirs)}${/RETIRED/.test(match.status?.type?.name ?? "") ? " ret." : ""}`,
      };
    });
  const roads = [road(home), road(away)];
  const roundCode = (round) => ({ "Round 1": "R1", "Round 2": "R2", "Round 3": "R3", "Round 4": "R4", Quarterfinal: "QF", Semifinal: "SF", Final: "F" })[round] ?? round;

  const setPairs = home.sets.map((set, index) => [set.value, away.sets[index]?.value ?? 0]);
  const homeSets = setPairs.filter(([h, a]) => h > a).length, awaySets = setPairs.length - homeSets;
  const winner = home.winner ? home : away;
  const note = comp.notes?.[0];
  const court = note?.type?.split(" - ")[1];
  const roundName = comp.round?.displayName ?? note?.type?.split(" - ")[0] ?? "Match";
  const scoreText = setPairs.map(([h, a]) => (winner === home ? `${h}-${a}` : `${a}-${h}`)).join(", ");
  const pack = {
    id: entry.id,
    sport: "tennis",
    leagueId: entry.leagueId,
    status: entry.state,
    kickoff: entry.kickoff,
    rewardXp: entry.rewardXp,
    volumeOz: entry.volumeOz,
    source: { provider: "ESPN", eventId: `${entry.event}/${entry.competition}`, url: compUrl, date: comp.date, fetchedAt: new Date().toISOString() },
    teams: Object.fromEntries([["home", home], ["away", away]].map(([key, player]) => [key, { id: player.id, name: player.athlete.displayName, shortName: surname(player).slice(0, 3).toUpperCase(), color: "#5cdfff", secondaryColor: "#ffffff" }])),
    homeScore: homeSets,
    awayScore: awaySets,
    tennisSets: setPairs,
    resultLine: `${surname(winner)} won ${scoreText}`,
  };
  const games = (pairs, side) => pairs.reduce((sum, pair) => sum + pair[side], 0);
  const tiebreaksIn = (player, other) => player.sets.filter((set, index) => set.tiebreak != null && set.value > (other.sets[index]?.value ?? 0)).length;
  const before = (index, pick) => roads[index].reduce((sum, match) => sum + pick(match), 0);
  const row = (label, h, a, format = String) => ({ label, home: format(h), away: format(a), homeValue: Number(h) || 0, awayValue: Number(a) || 0 });
  const seasonValue = (player, name) => player.seasonStats[name]?.value;
  const prize = (value) => (value == null ? "—" : `$${(value / 1e6).toFixed(1)}M`);
  pack.scoreboard = {
    statsTitle: "MATCH & ROAD TO THE FINAL",
    facts: [
      { label: "STATUS", value: "FINAL" },
      { label: "PLAYED", value: `${realDate(comp.date)} (ESPN)` },
      { label: "ROUND", value: roundName },
      { label: "COURT", value: court ?? "—" },
    ],
    intel: {
      competition: `${event.name ?? "Tournament"} // ${entry.draw} ${roundName}`,
      season: String(year),
      venue: [court, comp.venue?.address?.summary].filter(Boolean).join(" // ") || "—",
      facts: [
        { label: "ESPN DATE", value: realDate(comp.date) },
        { label: "SEEDS", value: `${home.seed ? `(${home.seed}) ` : ""}${surname(home)} · ${away.seed ? `(${away.seed}) ` : ""}${surname(away)}` },
        { label: "FORMAT", value: `Best of ${comp.format?.regulation?.periods ?? 5} sets` },
      ],
      resultNote: clean(note?.text) || pack.resultLine,
    },
    stats: [
      row("SETS WON", homeSets, awaySets),
      row("GAMES WON", games(setPairs, 0), games(setPairs, 1)),
      row("TIEBREAKS WON", tiebreaksIn(home, away), tiebreaksIn(away, home)),
      row("MATCHES WON EN ROUTE", before(0, (match) => Number(match.won)), before(1, (match) => Number(match.won))),
      row("SETS DROPPED EN ROUTE", before(0, (match) => match.setsLost), before(1, (match) => match.setsLost)),
      row("GAMES LOST EN ROUTE", before(0, (match) => match.gamesLost), before(1, (match) => match.gamesLost)),
      row(`${year} SINGLES WINS`, seasonValue(home, "singlesWon") ?? 0, seasonValue(away, "singlesWon") ?? 0),
      row(`${year} SINGLES TITLES`, seasonValue(home, "singlesTitles") ?? 0, seasonValue(away, "singlesTitles") ?? 0),
    ],
    scoreRows: home.sets.map((set, index) => ({ label: `SET ${index + 1}`, home: String(set.value), away: String(away.sets[index]?.value ?? "—") })),
    trace: { title: "GAMES WON BY SET", unit: "GAMES", ticks: setPairs.map((_, index) => `SET ${index + 1}`), home: setPairs.map(([h]) => h), away: setPairs.map(([, a]) => a) },
    timeline: setPairs.map(([h, a], index) => ({ minute: `SET ${index + 1}`, side: h > a ? "home" : "away", type: "score", player: `${surname(h > a ? home : away)} takes it ${Math.max(h, a)}-${Math.min(h, a)}`, scoreDisplay: `${setPairs.slice(0, index + 1).filter(([x, y]) => x > y).length}-${setPairs.slice(0, index + 1).filter(([x, y]) => y > x).length}` })),
    commentary: [
      ...[0, 1].flatMap((index) => roads[index].map((match) => ({ minute: roundCode(match.round), side: index === 0 ? "home" : "away", text: `${[home, away][index].athlete.displayName} ${match.won ? "bt" : "lost to"} ${match.opponent} ${match.score}` }))),
      ...setPairs.map(([h, a], index) => ({ minute: `SET ${index + 1}`, side: h > a ? "home" : "away", kind: "score", text: `${surname(h > a ? home : away)} wins set ${index + 1} ${Math.max(h, a)}-${Math.min(h, a)}; sets ${setPairs.slice(0, index + 1).filter(([x, y]) => x > y).length}-${setPairs.slice(0, index + 1).filter(([x, y]) => y > x).length}` })),
      { minute: roundCode(roundName), kind: "score", side: winner === home ? "home" : "away", text: clean(note?.text) || pack.resultLine },
    ],
    homeLineup: { formation: "SINGLES", confirmed: true, players: [{ name: home.athlete.displayName, shortName: surname(home), number: home.seed ?? 0, role: home.seed ? `SEED ${home.seed}` : "UNSEEDED" }], substitutes: [] },
    awayLineup: { formation: "SINGLES", confirmed: true, players: [{ name: away.athlete.displayName, shortName: surname(away), number: away.seed ?? 0, role: away.seed ? `SEED ${away.seed}` : "UNSEEDED" }], substitutes: [] },
    players: [home, away].map((player, index) => ({
      id: player.id,
      name: player.athlete.displayName,
      shortName: surname(player),
      teamId: player.id,
      role: player.seed ? `Seed ${player.seed}` : "Unseeded",
      ...(player.athlete.headshot?.href ? { image: player.athlete.headshot.href } : {}),
      stats: [
        { label: "AGE", value: String(player.athlete.age ?? "—") },
        { label: "COUNTRY", value: player.athlete.flag?.alt ?? "—" },
        { label: "BIRTHPLACE", value: player.athlete.birthPlace?.summary ?? "—" },
        { label: "HEIGHT", value: player.athlete.displayHeight ?? "—" },
        { label: "PLAYS", value: player.athlete.hand?.displayValue ? `${player.athlete.hand.displayValue}-handed` : "—" },
        { label: "PRO SINCE", value: String(player.athlete.debutYear ?? "—") },
        { label: `${year} SINGLES W-L`, value: `${seasonValue(player, "singlesWon") ?? "—"}-${seasonValue(player, "singlesLost") ?? "—"}` },
        { label: `${year} TITLES`, value: String(seasonValue(player, "singlesTitles") ?? "—") },
        { label: `${year} PRIZE MONEY`, value: prize(seasonValue(player, "prize")) },
        { label: "SETS IN THIS MATCH", value: String(index === 0 ? homeSets : awaySets) },
      ],
      inningsTape: [
        ...roads[index].map((match) => ({ marker: roundCode(match.round), text: `${match.won ? "bt" : "lost to"} ${match.opponent} ${match.score}`, kind: match.won ? "score" : "wicket" })),
        { marker: roundCode(roundName), text: `${player.winner ? "bt" : "lost to"} ${(index === 0 ? away : home).athlete.displayName} ${setLine(player.sets, (index === 0 ? away : home).sets)}`, kind: player.winner ? "score" : "wicket" },
      ],
    })),
    pulse: {
      value: `${homeSets}-${awaySets}`,
      label: `${surname(winner).toUpperCase()} WINS`,
      caption: "SETS",
      side: winner === home ? "home" : "away",
      statusLabel: "FULL TIME",
      subtitle: `${event.name ?? ""} ${roundName}`.trim(),
      metrics: [
        { label: "GAMES", value: `${games(setPairs, 0)} - ${games(setPairs, 1)}` },
        { label: "SEEDS", value: `${home.seed ?? "—"} v ${away.seed ?? "—"}` },
      ],
    },
  };
  return pack;
}

/* ---- the pack -------------------------------------------------------------- */

function base(entry, teams, summary) {
  const header = summary.header;
  const date = header.competitions[0].date;
  const attendance = Number(summary.gameInfo?.attendance) || 0;
  const league = header.league?.name ?? header.competitions[0].league?.name;
  const year = Number(header.season?.year) || new Date(date).getUTCFullYear();
  const seasonNote = (summary.notes ?? []).find((note) => note.type === "season")?.text;
  const season = header.season?.name
    ?? (entry.leagueId === "wnba" ? `${year} WNBA season`
      : entry.sport === "basketball" ? `${year - 1}-${String(year).slice(2)} ${header.league?.abbreviation ?? "NBA"} season`
      : seasonNote ? `${header.league?.abbreviation ?? league ?? ""} ${seasonNote}`.trim() : String(year));
  return {
    id: entry.id,
    sport: entry.sport,
    leagueId: entry.leagueId,
    status: entry.state,
    kickoff: entry.kickoff,
    rewardXp: entry.rewardXp,
    volumeOz: entry.volumeOz,
    source: { provider: "ESPN", eventId: entry.event, url: `${site}/${entry.path}/summary?event=${entry.event}`, date, fetchedAt: new Date().toISOString(), ...(entry.freeze ? { freeze: entry.freeze } : {}) },
    teams: { home: { ...teams.home }, away: { ...teams.away } },
    scoreboard: {
      facts: [
        { label: "STATUS", value: entry.state === "live" ? (entry.freeze ? "LIVE" : header.competitions[0].status.type.detail.toUpperCase()) : entry.state === "finished" ? "FULL TIME" : "PRE-MATCH" },
        { label: entry.state === "scheduled" ? "SCHEDULED" : "PLAYED", value: `${realDate(date)} (ESPN)` },
        { label: "VENUE", value: entry.venue ?? summary.gameInfo?.venue?.fullName ?? "TBC" },
        ...(attendance > 0 && entry.state !== "scheduled" ? [{ label: "ATTENDANCE", value: attendance.toLocaleString("en-GB") }] : []),
      ],
      intel: {
        competition: league ?? entry.leagueId.toUpperCase(),
        season,
        venue: entry.venue ?? venueOf(summary),
        ...(attendance > 0 && entry.state !== "scheduled" ? { attendance: attendance.toLocaleString("en-GB") } : {}),
        facts: [{ label: "ESPN DATE", value: realDate(date) }],
      },
    },
  };
}

const packFile = (entry) => `${entry.sport}-${entry.id}.json`;

function finish(pack) {
  const { teams, ...rest } = pack;
  const strip = ({ score, winner, linescores, ...team }) => team;
  return { ...rest, home: strip(teams.home), away: strip(teams.away) };
}

const converters = { football, basketball, cricket, tennis };
mkdirSync(outDir, { recursive: true });
let failures = 0;
for (const entry of manifest) {
  if (only.length && !only.includes(entry.id)) continue;
  const file = join(outDir, packFile(entry));
  try {
    const summary = entry.sport === "tennis" ? undefined : await getJson(`${site}/${entry.path}/summary?event=${entry.event}`);
    const state = summary?.header.competitions[0].status.type.state;
    if (entry.liveSnapshot && state !== "in" && existsSync(file) && !refreshLive) {
      if (entry.sport === "basketball") await refreshKeptBasketball(file, entry, summary);
      console.log(`kept   ${entry.sport} ${entry.id}: the game is no longer live (${state}); stored live snapshot kept`);
      continue;
    }
    const pack = finish(await converters[entry.sport](entry, summary));
    if (entry.expect) {
      const got = entry.sport === "tennis" ? [pack.home.name, pack.away.name] : [pack.home.shortName, pack.away.shortName];
      if (got[0] !== entry.expect[0] || got[1] !== entry.expect[1]) throw new Error(`expected ${entry.expect.join(" v ")}, ESPN has ${got.join(" v ")}`);
    }
    if (entry.attach) pack.attach = true;
    for (const side of [pack.scoreboard.homeLineup, pack.scoreboard.awayLineup]) {
      for (const player of [...(side?.players ?? []), ...(side?.substitutes ?? [])]) if (player.playerId && !profiles.has(`${entry.sport}/${player.playerId}`)) player.noProfile = true;
    }
    writeFileSync(file, `${JSON.stringify(pack, null, 1)}\n`);
    console.log(`wrote  ${entry.sport} ${entry.id} ${pack.home.shortName} v ${pack.away.shortName} [${entry.state}] ${pack.homeScore ?? ""}${pack.homeScore != null ? " - " : ""}${pack.awayScore ?? ""}`);
  } catch (error) {
    failures += 1;
    console.error(`FAILED ${entry.sport} ${entry.id}: ${error.message}`);
  }
}

// The index the app imports: every pack on disk, in manifest order.
const stored = manifest.filter((entry) => existsSync(join(outDir, packFile(entry))));
writeFileSync(join(outDir, "index.ts"), [
  "// Generated by scripts/sync-espn-matches.mjs: every ESPN match pack, in manifest order.",
  ...stored.map((entry, index) => `import pack${index} from "./${packFile(entry)}";`),
  "",
  `export const espnPackFiles: unknown[] = [${stored.map((_, index) => `pack${index}`).join(", ")}];`,
  "",
].join("\n"));
if (failures) process.exit(1);
