import test from "node:test";
import assert from "node:assert/strict";
import { selectPublishedPlayers } from "../src/mocks/players/publication";

test("selects the ranked first half of each sport without changing the local list", () => {
  const all = [{sport:"football", id:1}, {sport:"cricket", id:1}, {sport:"football", id:2},
    {sport:"football", id:3}, {sport:"cricket", id:2}, {sport:"football", id:4}, {sport:"cricket", id:3}];
  assert.deepEqual(selectPublishedPlayers(all), [all[0], all[1], all[2], all[4]]);
  assert.equal(all.length, 7);
  assert.deepEqual(selectPublishedPlayers([]), []);
});
