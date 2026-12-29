// Turns Cricsheet's all_male_json.zip into one compact JSON line a match, read straight from the archive.
//   node scripts/cricket-records/read-matches.mjs <cacheDir>      expects <cacheDir>/all_male_json.zip, writes lines-0…3.ndjson
import { openSync, readSync, fstatSync, writeFileSync, appendFileSync } from "node:fs";
import { inflateRawSync } from "node:zlib";
import { join } from "node:path";
import { Worker, isMainThread, workerData, parentPort } from "node:worker_threads";
const dir = isMainThread ? process.argv[2] : workerData.dir;
const fd = openSync(join(dir, "all_male_json.zip"), "r");
const at = (pos, len) => { const b = Buffer.alloc(len); readSync(fd, b, 0, len, pos); return b; };
function entries() {
  const size = fstatSync(fd).size, tail = at(size - 65557, 65557), e = tail.lastIndexOf(Buffer.from([0x50,0x4b,5,6]));
  const len = tail.readUInt32LE(e + 12), off = tail.readUInt32LE(e + 16), dirb = at(off, len), out = [];
  for (let p = 0; p < len;) { const n = dirb.readUInt16LE(p+28), x = dirb.readUInt16LE(p+30), c = dirb.readUInt16LE(p+32);
    out.push([dirb.toString("utf8", p+46, p+46+n), dirb.readUInt32LE(p+42), dirb.readUInt32LE(p+20)]); p += 46+n+x+c; }
  return out.filter(([n]) => n.endsWith(".json"));
}
function load([, off, size]) { const h = at(off, 30); return JSON.parse(inflateRawSync(at(off + 30 + h.readUInt16LE(26) + h.readUInt16LE(28), size))); }
const byBowler = new Set(["bowled","caught","caught and bowled","lbw","stumped","hit wicket"]);
export function reduce(id, m) {
  const i = m.info, ids = i.registry?.people ?? {}, P = {};
  const who = n => ids[n] ?? n;
  for (const [t, team] of i.teams.entries()) for (const n of i.players?.[team] ?? []) P[who(n)] = { t, n };
  const get = n => P[who(n)] ??= { n };
  for (const inn of m.innings ?? []) {
    if (inn.super_over) continue;
    const bat = {}, bowl = {};
    const b = n => bat[who(n)] ??= [0,0,0,0,0]; const w = n => bowl[who(n)] ??= [0,0,0,0,0];
    for (const o of inn.overs ?? []) {
      const over = {};
      for (const d of o.deliveries) {
        const x = d.extras ?? {}, B = b(d.batter), W = w(d.bowler), r = d.runs.batter; b(d.non_striker);
        B[0] += r; if (!x.wides) B[1]++;
        if (r === 4 && !d.runs.non_boundary) B[2]++; if (r === 6 && !d.runs.non_boundary) B[3]++;
        const legal = !x.wides && !x.noballs, c = r + (x.wides ?? 0) + (x.noballs ?? 0);
        if (legal) W[0]++; W[1] += c; if (legal && !c) W[4]++;
        const v = over[who(d.bowler)] ??= [0,0]; v[0] += legal; v[1] += c;
        for (const k of d.wickets ?? []) {
          if (k.kind !== "retired hurt" && k.kind !== "retired not out") b(k.player_out)[4] = 1; else b(k.player_out);
          if (byBowler.has(k.kind)) W[2]++;
          if (k.kind === "caught and bowled") get(d.bowler).c = (get(d.bowler).c ?? 0) + 1;
          for (const f of k.fielders ?? []) if (f.name && !f.substitute) { const g = get(f.name); if (k.kind === "caught") g.c = (g.c ?? 0) + 1; if (k.kind === "stumped") g.s = (g.s ?? 0) + 1; }
        }
      }
      for (const [p, [balls, c]] of Object.entries(over)) if (balls >= (i.balls_per_over ?? 6) && !c) bowl[p][3]++;
    }
    for (const [p, v] of Object.entries(bat)) (( P[p] ??= {}).b ??= []).push(v);
    for (const [p, v] of Object.entries(bowl)) (( P[p] ??= {}).w ??= []).push(v);
  }
  return { id, type: i.match_type, tt: i.team_type, ev: i.event?.name, stage: i.event?.stage ?? i.event?.group, no: i.event?.match_number, season: String(i.season), d: i.dates[0], teams: i.teams, out: i.outcome, pom: i.player_of_match?.map(who), bpo: i.balls_per_over, P };
}
if (isMainThread) {
  const all = entries(), n = 4; console.log("matches", all.length); const t = Date.now();
  await Promise.all(Array.from({ length: n }, (_, k) => new Promise((ok, no) => new Worker(new URL(import.meta.url), { workerData: { k, n, dir }, resourceLimits: { maxOldGenerationSizeMb: 220 } }).on("exit", ok).on("error", no).on("message", v => console.log(v)))));
  console.log("seconds", (Date.now() - t) / 1000);
} else {
  const { k, n } = workerData, file = join(dir, `lines-${k}.ndjson`); writeFileSync(file, ""); let buf = [], bad = 0;
  entries().forEach((e, i) => { if (i % n !== k) return; try { buf.push(JSON.stringify(reduce(e[0].replace(".json", ""), load(e)))); } catch (x) { bad++; if (bad < 3) parentPort.postMessage(e[0] + " " + x.message); }
    if (buf.length > 200) { appendFileSync(file, buf.join("\n") + "\n"); buf = []; } });
  appendFileSync(file, buf.join("\n") + "\n"); parentPort.postMessage(`part ${k} done, unreadable ${bad}`);
}
