import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import test from "node:test";

import { coinStackTier } from "../src/features/economy/coin-stack-tier";
import { readEconomy, settleCoinReward, subscribeCoinRewards } from "../src/features/economy/state/economy-store";
import { coinBundles } from "../src/mocks/shop";

test("art follows the catalog and caps the drawing size for large payouts", () => {
  for (const { id, coins } of coinBundles) assert.equal(coinStackTier(coins), id);
  for (const value of [0, -1, NaN, Infinity]) assert.equal(coinStackTier(value), undefined);
  for (const [amount, tier] of [[1, "single"], [49, "single"], [50, "trio"], [249, "trio"], [250, "handful"], [999, "handful"], [5499, "rookie"], [1e9, "legendary"]] as const) {
    assert.equal(coinStackTier(amount), tier);
  }
  for (const amount of [1, 50, 250, ...coinBundles.map(bundle => bundle.coins)]) {
    for (const suffix of ["", "-collect"]) {
      assert.ok(existsSync(new URL(`../public/assets/oz-coins/${coinStackTier(amount)}${suffix}.webp`, import.meta.url)));
    }
  }
});

test("only newly settled positive rewards play, with their credited amount", (t) => {
  const storage = new Map<string, string>();
  Object.defineProperty(globalThis, "window", { configurable: true, value: {
    localStorage: {
      getItem: (key: string) => storage.get(key) ?? null,
      setItem: (key: string, value: string) => storage.set(key, value),
    },
  } });
  t.after(() => { Reflect.deleteProperty(globalThis, "window"); });
  const amounts: number[] = [];
  const unsubscribe = subscribeCoinRewards(amount => amounts.push(amount));
  const before = readEconomy().coins;
  const reward = { id: "bonus", coins: 127.5, title: "Bonus" };
  settleCoinReward(reward);
  settleCoinReward(reward);
  settleCoinReward({ ...reward, id: "empty", coins: 0 });
  assert.equal(readEconomy().coins, before + 127);
  unsubscribe();
  settleCoinReward({ ...reward, id: "later" });
  assert.deepEqual(amounts, [127]);
});
