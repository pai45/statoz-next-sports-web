import test from "node:test";
import assert from "node:assert/strict";
import { readEconomy, type EconomySnapshot } from "../src/features/economy";
import { allPlayerCards } from "../src/features/packs/data/catalog";
import { portraitForCard } from "../src/features/packs/data/portraits";
import { dayNumber, dealPrice, lookAround, lookFinder, piecesOf, planDay, priceOf, shelve, teamWorn } from "../src/features/shop/lib/looks";
import { buildShopCatalog, type Worn } from "../src/features/shop/lib/shop-catalog";
import { coerceDay, secondsLeft } from "../src/features/shop/state/day-store";
import { shopBanners, shopFrames } from "../src/mocks/shop";
import { shopSquads } from "../src/mocks/shop/squads.generated";
import { shopTeams } from "../src/mocks/shop/teams";
import { squads } from "../scripts/build-shop-squads.mjs";

const catalog = buildShopCatalog(allPlayerCards.flatMap((card) => { const src = portraitForCard(card); return src ? [{ card, src }] : []; }));
const find = lookFinder(catalog);
const item = (key: string) => catalog.find((product) => product.key === key)!;
const wallet = (owned: Partial<EconomySnapshot["owned"]> = {}): EconomySnapshot => { const economy = structuredClone(readEconomy()); return { ...economy, owned: { ...economy.owned, ...Object.fromEntries(Object.entries(owned).map(([key, ids]) => [key, [...economy.owned[key as "avatarIds"], ...ids]])) } }; };
const worn: Worn = { avatar: "adams", frame: null, banner: "south_africa" };
const days = Array.from({ length: 120 }, (_, index) => new Date(Date.UTC(2027, 0, 1 + index)).toISOString().slice(0, 10));

test("squads are the ones in the player directory", () => {
  assert.deepEqual(shopSquads, squads(), "run node --import ./tests/helpers/register-stats.mjs scripts/build-shop-squads.mjs");
});

test("every team has a squad, a frame and a banner, and its stars play for it", () => {
  assert.deepEqual(shopTeams.map((team) => team.frameId).sort(), Object.keys(shopSquads).sort());
  for (const team of shopTeams) {
    assert.ok(shopFrames.some((frame) => frame.id === team.frameId), team.frameId);
    assert.ok(shopBanners.some((banner) => banner.id === team.bannerId), team.bannerId);
    for (const playerId of team.stars) assert.ok(find({ frameId: team.frameId, playerId }), `${playerId} has left ${team.name}`);
  }
  assert.equal(find({ frameId: "frame_fer", playerId: "max-verstappen" }), null);
});

test("a day's deal is the same all day, new to the player, and saves them the frame and the banner", () => {
  const economy = wallet({ avatarIds: ["charles-leclerc"], frameIds: ["frame_mcl"] });
  const sports = new Set<string>(), tiers = new Set<string>(), names = new Set<string>();
  for (const day of days) {
    const plan = planDay(day, economy, find);
    assert.deepEqual(plan, planDay(day, economy, find));
    const deal = find(plan.deal!)!;
    assert.ok(deal.player.id !== "charles-leclerc" && deal.frame.id !== "frame_mcl");
    assert.deepEqual(dealPrice(deal, economy), { price: deal.player.price, saved: economy.owned.bannerIds.includes(deal.banner.id) ? 150 : 175 });
    sports.add(deal.frame.sport); tiers.add(deal.player.tier!); names.add(deal.player.id);
  }
  assert.equal(sports.size, 5);
  assert.ok(tiers.has("platinum") && tiers.has("gold") && tiers.has("silver"));
  assert.ok(names.size > 35, `${names.size} different players in 120 days`);
});

test("the looks are four other teams, from several sports, and one is built on a player of theirs", () => {
  for (const day of days) {
    const plan = planDay(day, wallet({ avatarIds: ["eng-bukayo-saka"] }), find);
    const looks = plan.looks.map((key) => find(key)!);
    assert.equal(new Set([plan.deal!.frameId, ...plan.looks.map((look) => look.frameId)]).size, 5, day);
    assert.ok(new Set(looks.map((look) => look.frame.sport)).size >= 3, day);
    if (plan.deal!.frameId !== "frame_ars") assert.ok(plan.looks.some((look) => look.playerId === "eng-bukayo-saka"), day);
  }
  // Somebody new has a free face to build on.
  const fresh = wallet();
  assert.ok(planDay(days[0], fresh, find).looks.some((look) => fresh.owned.avatarIds.includes(look.playerId)));
});

test("somebody who has everything still gets a page", () => {
  const all = wallet({ avatarIds: catalog.filter((product) => product.kind === "avatar").map((product) => product.id), frameIds: shopFrames.map((frame) => frame.id) });
  assert.deepEqual(planDay(days[0], all, find), { deal: null, looks: [] });
});

test("what is owned comes off the price", () => {
  const saka = find({ frameId: "frame_ars", playerId: "eng-bukayo-saka" })!;
  assert.equal(priceOf(piecesOf(saka), wallet()), 350, "the banner of a football club is the one everybody starts with");
  assert.equal(priceOf(piecesOf(saka), wallet({ avatarIds: ["eng-bukayo-saka"] })), 150);
  assert.deepEqual(dealPrice(saka, wallet({ frameIds: ["frame_ars"] })), { price: 200, saved: 0 });
});

test("only all three of one team make the glow", () => {
  assert.equal(teamWorn({ avatar: "charles-leclerc", frame: "frame_fer", banner: "ferrari" })?.name, "Ferrari");
  assert.equal(teamWorn({ avatar: "max-verstappen", frame: "frame_fer", banner: "ferrari" }), null);
  assert.equal(teamWorn({ avatar: "charles-leclerc", frame: "frame_fer", banner: "mclaren" }), null);
  assert.equal(teamWorn(worn), null);
});

test("the rest of a look follows from any part of it", () => {
  const around = (key: string, economy = wallet(), on = worn) => lookAround(item(key), on, economy, find);
  assert.equal(around("avatar:fra-kylian-mbappe")?.team.name, "Real Madrid");
  assert.equal(around("frame:frame_liv")?.player.plate, "Mac Allister");
  assert.equal(around("frame:frame_liv", wallet({ avatarIds: ["ger-florian-wirtz"] }))?.player.id, "ger-florian-wirtz");
  assert.equal(around("frame:frame_fcb", wallet(), { ...worn, avatar: "raphinha" })?.player.id, "raphinha");
  assert.equal(around("banner:ferrari")?.team.name, "Ferrari");
  // A stadium is every club's, a flag is not a tennis player's, and a club without players in the Shop has no look.
  for (const key of ["banner:stadium_night", "banner:green_red", "banner:nebula", "frame:frame_bvb", "avatar:arg-lionel-messi"]) assert.equal(around(key), null, key);
});

test("a shelf says one price for everything on it", () => {
  const name = (sport: string) => sport;
  for (const sport of ["football", "cricket", "basketball", "tennis", "motorsport"] as const) {
    const shelves = shelve(catalog.filter((product) => product.kind === "avatar"), "avatar", sport, name);
    assert.deepEqual(shelves.slice(0, 4).map((shelf) => shelf.id), ["platinum", "gold", "silver", "bronze"]);
    for (const shelf of shelves) assert.equal(new Set(shelf.products.map((product) => product.price)).size, 1, `${sport} ${shelf.id}`);
  }
  for (const [kind, price] of [["frame", 150], ["banner", 25]] as const) {
    const all = catalog.filter((product) => product.kind === kind), shelves = shelve(all, kind, "football", name);
    assert.ok(all.every((product) => product.price === price));
    assert.equal(shelves.flatMap((shelf) => shelf.products).length, all.length);
  }
});

test("a saved day is read back, and a broken one is not", () => {
  const day = { version: 1, day: "2027-01-01", opened: true, ...planDay("2027-01-01", wallet(), find) };
  assert.deepEqual(coerceDay(JSON.parse(JSON.stringify(day))), day);
  for (const bad of [null, 3, {}, { ...day, version: 2 }, { ...day, looks: [{}] }, { ...day, deal: "x" }]) assert.equal(coerceDay(bad), null);
  assert.equal(dayNumber("2027-01-02") - dayNumber("2027-01-01"), 1);
  assert.equal(secondsLeft(new Date(2027, 0, 1, 23, 59, 30).getTime()), 30);
});
