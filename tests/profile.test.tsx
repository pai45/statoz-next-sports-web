import assert from "node:assert/strict";
import fs from "node:fs";
import test from "node:test";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";

import { guidePictures } from "../src/features/how-to-play/components/guide-pictures";
import { guideAfter, guides } from "../src/features/how-to-play/data/guides";
import { MedalArt } from "../src/features/profile/components/medal-art";
import { signedCoins } from "../src/features/profile/components/parts";
import { coinWords } from "../src/features/profile/data/coin-words";
import { levelFrames, levelRewards, nextReward, rewardBetween } from "../src/features/profile/data/levels";
import { finest, hanging, medalIds, medals, medalStanding, medalStandings, nearest, stillToDo, type MedalCounts } from "../src/features/profile/data/medals";
import { rivalDossier } from "../src/features/profile/data/rival-dossier";
import { supportMail, topics } from "../src/features/profile/data/topics";
import { rightBySport, type PlayedMatch } from "../src/features/profile/history/record";
import { countMedals, fullLooks } from "../src/features/profile/state/medals";
import { frameArt } from "../src/features/shop/lib/shop-art";
import { gameRegistry, isGameLive } from "../src/mocks/games";
import { rivalLook, rivalRoster } from "../src/mocks/leaderboard";
import { shopBanners, shopFrames } from "../src/mocks/shop";
import type { GameId } from "../src/features/games/types";

const nothing = Object.fromEntries(medalIds.map((id) => [id, 0])) as MedalCounts;
const medal = (id: string) => medals.find((one) => one.id === id)!;

test("every medal climbs bronze, silver, gold, platinum", () => {
  for (const one of medals) {
    assert.deepEqual([...one.steps], [...new Set(one.steps)].sort((a, b) => a - b), one.name);
    assert.equal(medalStanding(one, one.steps[0] - 1).tier, 0, one.name);
    one.steps.forEach((step, i) => assert.equal(medalStanding(one, step).tier, i + 1, one.name));
    assert.equal(medalStanding(one, 1e9).next, null);
  }
});

test("a medal says what is left, with one of something in the singular", () => {
  assert.equal(stillToDo(medalStanding(medal("eye"), 9)), "1 more right answer");
  assert.equal(stillToDo(medalStanding(medal("eye"), 10)), "40 more right answers");
  assert.equal(stillToDo(medalStanding(medal("eye"), 500)), "");
});

test("nothing played is nothing won, nothing near and nothing hanging", () => {
  const all = medalStandings(nothing);
  assert.deepEqual([finest(all), nearest(all), hanging(all, ["eye", "fire"])], [[], [], []]);
  assert.deepEqual(countMedals({ played: [], placed: [], plays: [], streak: 0, looks: 0, duelsWon: 0 }), nothing);
});

test("the stage hangs what was chosen first, and only what is won", () => {
  const all = medalStandings({ ...nothing, eye: 200, fire: 3, quiz: 2 });
  assert.deepEqual(hanging(all, ["fire", "quiz"]).map(({ id }) => id), ["fire", "eye"]);
  assert.deepEqual(finest(all).map(({ id }) => id), ["eye", "fire"]);
});

test("a duel is no quiz, and a quiz missed is not solved", () => {
  const play = { sport: "football", name: "", dayKey: "2027-01-01", score: "" } as const;
  const counts = countMedals({ played: [], placed: [], streak: 0, looks: 0, duelsWon: 1, plays: [{ ...play, id: "a", game: "duel", tone: "hit" }, { ...play, id: "b", game: "connections", tone: "hit" }, { ...play, id: "c", game: "connections", tone: "miss" }] as never });
  assert.deepEqual([counts.quiz, counts.solve, counts.all, counts.rival], [2, 1, 1, 1]);
  assert.equal(fullLooks({ frameIds: [], bannerIds: [], avatarIds: [] }), 0);
});

test("a medal is drawn with its next metal rising only while there is one", () => {
  const draw = (have: number) => renderToStaticMarkup(<MedalArt medal={medalStanding(medal("eye"), have)} size={80} />);
  assert.match(draw(30), /clipPath/);
  assert.doesNotMatch(draw(500), /clipPath/);
});

test("a level's frame is not for sale, and each has its picture", () => {
  for (const { frameId } of levelFrames) {
    assert.ok(!shopFrames.some(({ id }) => id === frameId), frameId);
    assert.ok(fs.existsSync(`public${frameArt(frameId)}`), frameId);
  }
  assert.equal(nextReward(0)?.level, levelRewards[0].level);
  assert.equal(nextReward(99), undefined);
  assert.equal(rewardBetween(4, 10)?.level, 10);
  assert.equal(rewardBetween(5, 7), undefined);
});

test("what came in and went out is said in words, never in the stores' capitals", () => {
  const said = (title: string, subtitle?: string, id = "x") => coinWords({ id, title, subtitle });
  assert.deepEqual([said("PICK STAKE", "Liverpool · EPL").title, said("PICK STAKE", "Liverpool · EPL").kind], ["Liverpool", "pick"]);
  assert.equal(said("FANTASY ENTRY", "Arsenal vs Chelsea").title, "Arsenal v Chelsea");
  assert.deepEqual(said("SHOP PURCHASE", "Arsenal", "purchase-frame-frame_ars-1700").item, { kind: "frame", id: "frame_ars" });
  for (const title of ["OPENING BALANCE", "STREAK MILESTONE", "FRIEND JOINED", "LEVEL REWARD", "FOOTBALL QUIZ STAR", "BINGO LIFELINE", "SOMETHING NEW"]) assert.doesNotMatch(said(title).title, /[A-Z]{3}/, title);
  assert.deepEqual([signedCoins(1250), signedCoins(-84), signedCoins(0)], ["+1,250", "−84", "0"]);
});

test("history counts right answers for each sport that was predicted", () => {
  const one = (sport: string, good: number, total: number, state = "settled") => ({ match: { id: `${sport}${good}`, sport, kickoff: "2027-01-01T12:00:00Z", home: { name: "A" }, away: { name: "B" } }, good, total, state, quizzes: [], sealed: [] }) as unknown as PlayedMatch;
  assert.deepEqual(rightBySport([one("cricket", 1, 2), one("football", 3, 4), one("football", 0, 2), one("basketball", 0, 0, "ready")]), [{ sport: "football", percent: 50 }, { sport: "cricket", percent: 50 }, { sport: "basketball", percent: null }]);
});

test("a message is an email of theirs, with nothing lost on the way", () => {
  const { href } = supportMail(topics[0], "It broke & stopped\nat 90%?", ["Player: AB12-CD34"]), url = new URL(href);
  assert.equal(url.protocol, "mailto:");
  assert.equal(url.searchParams.get("body"), "It broke & stopped\nat 90%?\n\n--\nPlayer: AB12-CD34");
});

test("every guide has a picture for each step, and a way to do it", () => {
  for (const guide of guides) {
    assert.equal(guidePictures[guide.id].length, guide.steps.length, guide.title);
    if ("format" in guide.go) { const { format } = guide.go; assert.ok((Object.keys(gameRegistry) as GameId[]).some((game) => isGameLive(game) && gameRegistry[game].format === format), guide.title); }
  }
  // Round once through all of them.
  const seen = new Set<string>();
  for (let guide = guides[0]; !seen.has(guide.id); guide = guideAfter(guide)) seen.add(guide.id);
  assert.equal(seen.size, guides.length);
});

test("every quiz in the Quiz tab has its guide", () => {
  const told = new Set(guides.flatMap(({ go }) => ("format" in go ? [go.format] : [])));
  const live = (Object.keys(gameRegistry) as GameId[]).filter(isGameLive).map((game) => gameRegistry[game].format).filter((format) => format !== "arcade" && format !== "mystery");
  assert.deepEqual([...new Set(live)].filter((format) => !told.has(format)), []);
});

test("a stronger rival has the finer medals", () => {
  const worth = (name: string, xp: number) => medalStandings(rivalDossier({ name, xp }).medals).reduce((sum, { tier }) => sum + tier, 0);
  assert.ok(worth("NovaQ", 3878) > worth("NovaQ", 1900));
  assert.deepEqual(rivalDossier({ name: "NovaQ", xp: 3878 }), rivalDossier({ name: "NovaQ", xp: 3878 }));
});

test("every rival wears a frame and a banner the Shop has", () => {
  for (const { name } of rivalRoster) {
    const { frameId, bannerId } = rivalLook(name);
    assert.ok(shopBanners.some(({ id }) => id === bannerId), `${name}: ${bannerId}`);
    assert.ok(frameId === null || shopFrames.some(({ id }) => id === frameId), `${name}: ${frameId}`);
  }
  assert.deepEqual(rivalLook("nobody"), rivalLook("nobody"));
});
