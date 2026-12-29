// Career totals by format from a cricketer's Wikipedia infobox, brought up to date with the matches since.
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

const formats = [["test", /\bTests?\b/i, "Test"], ["odi", /One Day International|\bODIs?\b/i, "ODI"], ["t20i", /Twenty20 International|\bT20Is?\b/i, "T20"], ["fc", /First-class|\bFC\b/i], ["la", /List A|\bLA\b/i], ["t20", /Twenty20|\bT20s?\b/i]];
const clean = v => v?.replace(/<ref[\s\S]*?(<\/ref>|\/>)/g, "").replace(/<!--[\s\S]*?-->/g, "").replace(/\{\{(?:nowrap|small|0)\|?([^{}]*)\}\}/gi, "$1").replace(/&nbsp;/g, " ").replace(/'''?/g, "").trim();
const count = v => { const n = clean(v)?.replace(/[,\s]/g, ""); return n && /^\d+$/.test(n) ? Number(n) : undefined; };
const months = "January February March April May June July August September October November December".split(" ");
function isoDate(v = "") {
  const t = clean(v).replace(/\{\{date\|([^}|]*)[^}]*\}\}/i, "$1");
  let m = t.match(/(\d{1,2})\s+([A-Z][a-z]+),?\s+(\d{4})/) ?? t.match(/([A-Z][a-z]+)\s+(\d{1,2}),?\s+(\d{4})/);
  if (!m) { m = t.match(/(\d{4})[|-](\d{1,2})[|-](\d{1,2})/); return m && `${m[1]}-${m[2].padStart(2, "0")}-${m[3].padStart(2, "0")}`; }
  const [d, name] = /^\d/.test(m[1]) ? [m[1], m[2]] : [m[2], m[1]], at = months.findIndex(x => x.startsWith(name.slice(0, 3)));
  return at < 0 ? undefined : `${m[3]}-${String(at + 1).padStart(2, "0")}-${d.padStart(2, "0")}`;
}
export function parseInfobox(text) {
  const field = {};
  for (const m of text.matchAll(/^\s*\|\s*([\w ]+?)\s*=[ \t]*(.*)$/gm)) field[m[1].toLowerCase().replace(/ /g, "_")] ??= m[2];
  const asOf = isoDate(field.date), out = {};
  for (let i = 1; i <= 6; i++) {
    const title = clean(field["column" + i]), found = title && formats.find(([, is]) => is.test(title));
    const matches = count(field["matches" + i]);
    if (!found || !matches || out[found[0]]) continue;
    const [hundreds, fifties] = (clean(field["100s/50s" + i] ?? field["100s_50s" + i]) ?? "").split("/").map(count);
    const [catches, stumpings] = (clean(field["catches/stumpings" + i] ?? field["catches_stumpings" + i]) ?? "").split("/").map(count);
    const plain = name => clean(field[name + i])?.replace(/[–-]/g, "/").match(/^[\d.]+(\/[\d.]+)?\*?/)?.[0];
    out[found[0]] = { matches, runs: count(field["runs" + i]), batAvg: plain("bat_avg"), hundreds, fifties, high: plain("top_score"), balls: count(field["deliveries" + i]), wickets: count(field["wickets" + i]), bowlAvg: plain("bowl_avg"), best: plain("best_bowling"), five: count(field["fivefor" + i]), catches, stumpings };
  }
  return { asOf, formats: out };
}
export function loadCareers(cache) {
  if (!existsSync(join(cache, "infobox.json"))) return new Map();
  const titles = JSON.parse(readFileSync(join(cache, "titles.json"), "utf8")), pages = JSON.parse(readFileSync(join(cache, "infobox.json"), "utf8"));
  return new Map(Object.entries(titles).flatMap(([id, title]) => title && pages[title] ? [[id, parseInfobox(pages[title])]] : []));
}
