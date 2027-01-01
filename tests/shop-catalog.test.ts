import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { sportOrder } from "../src/domain/sports";
import { readEconomy } from "../src/features/economy";
import { allPlayerCards } from "../src/features/packs/data/catalog";
import { portraitForCard } from "../src/features/packs/data/portraits";
import { bannerById } from "../src/features/shop/lib/banners";
import { avatarFace, bannerArt } from "../src/features/shop/lib/shop-art";
import { avatarPrices, buildShopCatalog, inOrder, searchShop, slotFromTab, surname, type Worn } from "../src/features/shop/lib/shop-catalog";
import { avatarOptions } from "../src/mocks/onboarding/avatars";
import { coinBundles, shopBanners, shopFrames } from "../src/mocks/shop";

const avatars = allPlayerCards.flatMap((card) => {
  const src = portraitForCard(card);
  return src ? [{ card, src }] : [];
});
const catalog = buildShopCatalog(avatars);
const of = (kind: string) => catalog.filter((product) => product.kind === kind);
const wallet = () => structuredClone(readEconomy());
const worn: Worn = { avatar: "adams", frame: null, banner: "south_africa" };
const onDisk = (address: string) => existsSync(new URL(`../public${address}`, import.meta.url));

test("everything is for sale once, at its own price", () => {
  assert.equal(new Set(catalog.map((product) => product.key)).size, catalog.length);
  const free = new Set(avatarOptions.map((avatar) => avatar.id));
  for (const product of catalog) {
    if (product.kind === "avatar") assert.equal(product.price, free.has(product.id) ? 0 : avatarPrices[product.tier!], product.key);
    if (product.kind === "frame") assert.equal(product.price, shopFrames.find((frame) => frame.id === product.id)?.price);
    if (product.kind === "banner") assert.equal(product.price, shopBanners.find((banner) => banner.id === product.id)?.price);
  }
  // What a player starts with is theirs already, so the Shop must never ask for coins for it.
  for (const id of readEconomy().owned.avatarIds) assert.ok(free.has(id), id);
});

test("every picture the Shop hangs is on disk, at the small size", () => {
  const missing = catalog.filter((product) => !onDisk(product.art)).map((product) => product.art);
  assert.deepEqual(missing, [], "run node scripts/build-shop-art.mjs and node scripts/draw-illustrations.mjs");
  for (const banner of shopBanners) assert.ok(onDisk(bannerArt(banner, "stage")), banner.id);
  for (const bundle of coinBundles) assert.ok(onDisk(`/assets/shop/coins/${bundle.id}.webp`), bundle.id);
  for (const part of ["rig-wide", "rig-phone", "floor-wide", "floor-phone", "light-phone"]) assert.ok(onDisk(`/assets/shop/stage/${part}.svg`), part);
  assert.ok(of("avatar").filter((product) => product.price).every((product) => product.art.startsWith("/assets/shop/faces/")));
});

test("a face follows its id everywhere, a bought one too", () => {
  const player = of("avatar").find((product) => product.price)!;
  assert.equal(avatarFace(player.id), player.art);
  assert.equal(avatarFace("rodri"), "/assets/avatars/rodri.webp");
  assert.equal(avatarFace(undefined), avatarFace("nobody"));
  assert.equal(bannerById("gone").id, "south_africa");
});

test("plates carry the name on the shirt, and tell two of the same apart", () => {
  assert.equal(surname("Virgil van Dijk"), "van Dijk");
  assert.equal(surname("Kevin De Bruyne"), "De Bruyne");
  assert.equal(surname("Jaren Jackson Jr."), "Jackson Jr.");
  assert.equal(surname("Vinícius Júnior"), "Vinícius Júnior");
  assert.equal(surname("Rodri"), "Rodri");
  const names = new Map<string, Set<string>>();
  for (const product of of("avatar").filter((entry) => entry.price)) names.set(product.plate, (names.get(product.plate) ?? new Set()).add(product.name));
  const shared = [...names].filter(([, whose]) => whose.size > 1).map(([plate, whose]) => `${plate}: ${[...whose].join(", ")}`);
  assert.deepEqual(shared, []);
});

test("a search forgives accents and case, and needs every word", () => {
  const find = (query: string) => searchShop(catalog, query).map((product) => product.name);
  assert.ok(find("mbappe").some((name) => name.includes("Mbapp")));
  assert.ok(find("NEYMAR brazil").some((name) => name.startsWith("Neymar")));
  assert.deepEqual(find("neymar argentina"), []);
  assert.ok(find("ferrari").includes("Ferrari"));
  assert.ok(find("ferrari").includes("Charles Leclerc"));
  assert.equal(find("  ").length, catalog.length);
});

test("a collection opens on what is worn, then bought, then the best for sale, and the free ones last", () => {
  const economy = wallet();
  const players = of("avatar");
  const cheapest = players.filter((product) => product.price).at(-1)!;
  economy.owned.avatarIds.push(cheapest.id);
  const laid = inOrder(players, economy, worn, true);
  assert.equal(laid.length, players.length);
  assert.deepEqual(laid.slice(0, 2).map((product) => product.id), ["adams", cheapest.id]);
  assert.ok(laid.slice(-5).every((product) => product.price === 0));
  // The sports take turns, each with its best first.
  assert.deepEqual(laid.slice(2, 7).map((product) => product.sport), [...sportOrder]);
  for (const sport of sportOrder) {
    const ranks = laid.filter((product) => product.sport === sport && product.price && product !== cheapest).map((product) => product.rank);
    assert.deepEqual(ranks, [...ranks].sort((a, b) => b - a), sport);
  }
  const football = players.filter((product) => product.sport === "football" && product.price);
  assert.equal(inOrder(football, wallet(), worn, false)[0].rank, Math.max(...football.map((product) => product.rank)));
});

test("links from the old Shop still find their place", () => {
  assert.equal(slotFromTab("coins"), "coins");
  assert.equal(slotFromTab("borders"), "frame");
  assert.equal(slotFromTab("style"), "avatar");
  assert.equal(slotFromTab("players"), "avatar");
  assert.equal(slotFromTab("banners"), "banner");
  assert.equal(slotFromTab("unknown"), null);
});

test("the Shop keeps its rules: no locker, no loadout, gold only where coins are spent", () => {
  const root = new URL("../src/features/shop/", import.meta.url);
  const files = readdirSync(root, { recursive: true, encoding: "utf8" }).filter((name) => /\.(tsx?|css)$/.test(name));
  for (const name of files) assert.doesNotMatch(readFileSync(new URL(name.replaceAll("\\", "/"), root), "utf8"), /locker|loadout/i, name);
  const gold = files.flatMap((name) => readFileSync(new URL(name.replaceAll("\\", "/"), root), "utf8").match(/<Cta [^>]*\bprice=[^>]*>/g) ?? []);
  // Both spend coins: Buy, and the rest of a set right after a purchase.
  assert.deepEqual(gold.map((button) => button.match(/title="([^"]+)"/)?.[1]).sort(), ["Buy", "Complete the set"]);
});
