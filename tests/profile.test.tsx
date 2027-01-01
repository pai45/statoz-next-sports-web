import assert from "node:assert/strict";
import test from "node:test";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";

import { sportOrder } from "../src/domain/sports";
import { dailyGamesFor, gameRegistry } from "../src/mocks/games";
import { ProfileTabs, Today } from "../src/features/profile/components/profile-sections";
import { StatBand } from "../src/features/profile/components/stat-band";
import { AchievementShowcase } from "../src/features/profile/components/achievement-showcase";
import { achievementCatalog, unlockedAchievementCount } from "../src/features/profile/data/achievements";
import { rivalDossier } from "../src/features/profile/data/rival-dossier";

test("the selected profile section is the sole tab stop", () => {
  for (const selected of ["Career", "Wallet", "Account"] as const) {
    const html = renderToStaticMarkup(<ProfileTabs selected={selected} onSelect={() => {}} />);
    assert.equal(html.match(/aria-selected="true"/g)?.length, 1);
    assert.equal(html.match(/tabindex="0"/gi)?.length, 1);
    assert.match(html, new RegExp(`id="profile-${selected}"[^>]*aria-selected="true"`));
  }
});

test("a fresh profile offers one preview for each daily quiz in the chosen sport", () => {
  for (const sport of sportOrder) {
    const games = dailyGamesFor(sport);
    const html = renderToStaticMarkup(<Today sport={sport} />);
    assert.equal(html.match(/aria-pressed=/g)?.length ?? 0, games.length);
    if (games.length) {
      assert.ok(html.includes(`href="${gameRegistry[games[0]].href}"`));
      assert.equal(html.match(/aria-pressed="true"/g)?.length, 1);
    }
  }
});

test("earned medals precede locked ones and the shelf count covers the whole catalogue", () => {
  const stats = rivalDossier({ name: "Test", xp: 0, pro: false }).achievements;
  const unlocked = unlockedAchievementCount(stats);
  const html = renderToStaticMarkup(<AchievementShowcase stats={stats} featured />);
  assert.ok(html.includes(`${unlocked} of ${achievementCatalog.length} unlocked`));
  assert.equal(html.match(/class="badge"/g)?.length, 4);
  assert.equal(html.match(/data-earned="true"/g)?.length ?? 0, Math.min(unlocked, 4));
  if (unlocked > 0 && unlocked < 4) assert.ok(html.indexOf("Unlocked") < html.indexOf("% complete"));
});

test("only the profile links its tickets to personal history", () => {
  const props = { title: "Picks", icon: null, accent: "lime", stats: [{ label: "PICKS", value: 0 }] };
  assert.match(renderToStaticMarkup(<StatBand {...props} historyHref="/profile/history/pick" />), /href="\/profile\/history\/pick"/);
  assert.doesNotMatch(renderToStaticMarkup(<StatBand {...props} />), /href=/);
});
