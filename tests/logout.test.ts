import test, { beforeEach } from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";

const own = "statoz.next.sports-web.", saved = new Map<string, string>(), visit = new Map<string, string>();
const box = (held: Map<string, string>) => ({ getItem: (key: string) => held.get(key) ?? null, setItem: (key: string, value: string) => void held.set(key, value), removeItem: (key: string) => void held.delete(key) });
Object.assign(globalThis, {
  window: Object.assign(new EventTarget(), { localStorage: box(saved), sessionStorage: box(visit), setTimeout, clearTimeout }),
  StorageEvent: class extends Event { key: string | null; constructor(type: string, { key }: { key: string | null }) { super(type); this.key = key; } },
});

// A browser from before this was put right: nobody is logged in, and the last player's records lie open.
saved.set(`${own}account-data-owner.v1`, "maya@example.test").set(`${own}profile.v1`, "maya").set(`${own}matchcircle.v1`, "her comments");
const { signInLocal, signOut, deletePlayer } = await import("../src/features/auth/state/auth-session");
const { withGuestPlays } = await import("../src/features/auth/state/guest-plays");
const { readPicks, isExamplePick } = await import("../src/features/picks/state/picks-store");
const { readPredictions } = await import("../src/features/predictions/state/prediction-store");
const { readFriends, becomeFriends } = await import("../src/features/friends/state/friends-store");

/** What a guest could come across: everything but the accounts, which are kept under their own names. */
const open = () => [...saved.keys()].filter((key) => key !== `${own}accounts.v1` && !key.startsWith(`${own}account.`));
const afterLoading = open();

beforeEach(() => { signOut(); saved.clear(); visit.clear(); window.dispatchEvent(new StorageEvent("storage", { key: null })); });

test("a browser that still shows the last player puts their records away when it is opened", () => {
  assert.deepEqual(afterLoading, []);
});

test("nothing of a player is left when they log out, and all of it is back when they return", () => {
  signInLocal("maya@example.test");
  becomeFriends("Theo");
  for (const key of ["profile.v1", "economy.v1", "streaks.v1", "grandprix.v1", "matchcircle.v1", "shop-day.v1"]) saved.set(own + key, `"${key}"`);
  visit.set(`${own}trending.v1`, "picked by her clubs");
  const hers = new Map(open().map((key) => [key, saved.get(key)]));

  signOut();
  assert.deepEqual(open(), []);
  assert.equal(visit.size, 0);
  // Nothing on the page shows friends here, so the list must notice by itself.
  assert.deepEqual(readFriends().friends, []);

  signInLocal("maya@example.test");
  assert.deepEqual(new Map(open().map((key) => [key, saved.get(key)])), hers);
  assert.deepEqual(readFriends().friends, ["Theo"]);
});

test("another open tab hears of the logout before the records go, so it writes none for a player who has left", () => {
  signInLocal("maya@example.test");
  saved.set(`${own}profile.v1`, "maya");
  const gone: string[] = [], remove = window.localStorage.removeItem;
  window.localStorage.removeItem = (key) => { if (saved.has(key)) gone.push(key); remove(key); };
  signOut();
  window.localStorage.removeItem = remove;
  assert.equal(gone[0], `${own}auth.v2`);
  assert.ok(gone.includes(`${own}profile.v1`));
});

test("a guest has no picks and no predictions, not even the examples a new player starts with", () => {
  assert.deepEqual([readPicks().positions.length, Object.keys(readPredictions().predictions).length], [0, 0]);
  signInLocal("maya@example.test");
  assert.ok(readPicks().positions.length > 0 && readPicks().positions.every(isExamplePick));
  assert.ok(Object.keys(readPredictions().predictions).length > 0);
  signOut();
  assert.deepEqual([readPicks().positions.length, Object.keys(readPredictions().predictions).length], [0, 0]);
});

test("what a returning player played as a guest is added to their own, never over it", () => {
  const streak = `${own}streaks.v1`, quiz = `${own}daily-quiz.v1`, coins = `${own}economy.v1`, read = (key: string) => JSON.parse(saved.get(key)!);
  signInLocal("maya@example.test");
  saved.set(streak, JSON.stringify({ version: 1, activeDays: { overall: ["2027-01-01"] }, claimedMilestones: [7] }));
  saved.set(quiz, JSON.stringify({ bySport: { football: { "2027-01-01": { answers: [1, 2] } } }, settled: ["a"] }));
  saved.set(coins, "hers");
  signOut();
  saved.set(streak, JSON.stringify({ version: 1, activeDays: { overall: ["2027-01-01", "2027-01-02"] }, claimedMilestones: [] }));
  saved.set(quiz, JSON.stringify({ bySport: { football: { "2027-01-01": { answers: [9] }, "2027-01-02": { answers: [3] } } }, settled: ["a", "b"] }));
  saved.set(coins, "a guest's");
  signInLocal("maya@example.test");
  assert.deepEqual(read(streak), { version: 1, activeDays: { overall: ["2027-01-01", "2027-01-02"] }, claimedMilestones: [7] });
  assert.deepEqual(read(quiz), { bySport: { football: { "2027-01-01": { answers: [1, 2] }, "2027-01-02": { answers: [3] } } }, settled: ["a", "b"] });
  assert.equal(saved.get(coins), "hers");

  const duel = (id: string, mine: number[]) => ({ id, mine });
  assert.deepEqual(JSON.parse(withGuestPlays(JSON.stringify({ duels: [duel("a", [1])] }), JSON.stringify({ duels: [duel("a", [2]), duel("b", [3])] }))!), { duels: [duel("a", [1]), duel("b", [3])] });
  assert.equal(withGuestPlays("not a record", "{}"), "not a record");
});

test("a deleted player is gone for good, and nobody finds anything", () => {
  signInLocal("maya@example.test");
  saved.set(`${own}profile.v1`, "maya");
  deletePlayer();
  assert.deepEqual([open(), [...saved.keys()].filter((key) => key.includes("maya"))], [[], []]);
});

test("every record the site keeps is either a player's, and goes when they log out, or the browser's", () => {
  const browser = [
    "auth.v2", "accounts.v1", "account-data-owner.v1", "account.", "", // the accounts themselves
    "shop-muted.v1", "still.v1", "who-are-ya.guide.v1", "connections.guide.v1", // how this browser behaves, which a guest sets as well
    "trending.v1", "rail-slide.", "match-editorial-scroll", // one visit only
    "retro-innings:ready", // a message, never kept
  ];
  const session = readFileSync(new URL("../src/features/auth/state/auth-session.ts", import.meta.url), "utf8");
  const players = new Set([...session.slice(session.indexOf("const quizKeys"), session.indexOf("const visitKeys")).matchAll(/"statoz\.next\.sports-web\.([^"]+)"/g)].map(([, name]) => name).concat("streaks.v1"));
  const loose = new Set<string>(), folder = new URL("../src/", import.meta.url);
  for (const file of readdirSync(folder, { recursive: true }) as string[]) {
    if (!/\.tsx?$/.test(file)) continue;
    for (const [, name] of readFileSync(new URL(file.replaceAll("\\", "/"), folder), "utf8").matchAll(/["'`]statoz\.next\.sports-web\.([\w.:-]*)/g)) if (!players.has(name) && !browser.includes(name)) loose.add(name);
  }
  assert.deepEqual([...loose], [], "put it on the list in auth-session.ts");
});
