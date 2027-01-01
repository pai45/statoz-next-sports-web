import test from "node:test";
import assert from "node:assert/strict";
import { loginHref, sanitizeReturnTo, setupHref } from "../src/features/auth/return-path";
import { isValidEmail, meantEmail, nameFromEmail } from "../src/features/auth/validation";
import type { DailyCardStatus } from "../src/features/games/daily/daily-status";
import type { GameId } from "../src/features/games/types";
import { board, boom, burst, floorAt, flyAway, hits, leaving, looseAt, numberAt, rested, shown } from "../src/features/onboarding/engine/coin-motion";
import { nextUp, playedQuiz } from "../src/features/onboarding/next-up";
import { sportFixtures } from "../src/mocks/matches/catalog";
import { clubByKey, clubOf, clubs, clubSports } from "../src/mocks/onboarding/followable-leagues";

const fresh = (): DailyCardStatus => ({ state: "new" });
const only = (done: Partial<Record<GameId, DailyCardStatus>>) => (game: GameId): DailyCardStatus => done[game] ?? { state: "new" };

test("logging in leads back to where they were, and never in a circle or off the site", () => {
  assert.equal(sanitizeReturnTo("/quiz/cricket?day=2#top"), "/quiz/cricket?day=2#top");
  for (const bad of [null, "", "https://elsewhere.com", "//elsewhere.com", "/login", "/login?returnTo=/shop", "/onboarding"]) assert.equal(sanitizeReturnTo(bad), "/", String(bad));
  assert.equal(loginHref("/shop?tab=coins"), "/login?returnTo=%2Fshop%3Ftab%3Dcoins");
  assert.equal(setupHref("/login"), "/onboarding?returnTo=%2F");
});

test("a slip in a well-known address is caught, and a name is taken from the address", () => {
  assert.equal(meantEmail("maya@gmial.com"), "maya@gmail.com");
  assert.equal(meantEmail("maya@gmail.com"), null);
  assert.equal(meantEmail("maya"), null);
  assert.ok(isValidEmail(" maya@gmail.com ") && !isValidEmail("maya@gmail"));
  assert.equal(nameFromEmail("maya.k92@gmail.com"), "Maya");
  assert.equal(nameFromEmail("92@gmail.com"), "");
  assert.equal(nameFromEmail("google@player.local"), "", "nobody is called Google");
  assert.ok(nameFromEmail("wolfeschlegelsteinhausen@x.com").length <= 16);
});

test("every club can have a crest of our own, and no club carries a badge", () => {
  assert.equal(new Set(clubs.map((club) => club.key)).size, clubs.length);
  for (const club of clubs) {
    assert.match(club.color, /^#[0-9a-f]{6}$/i, club.key);
    assert.ok(club.color2 || club.sport === "tennis", `${club.key} has no second colour`);
    assert.ok(club.shortName.length <= 4, club.key);
    assert.ok(!JSON.stringify(club).match(/\.(png|svg|webp)|https?:/), `${club.key} has a picture`);
  }
  for (const { sport, popular } of clubSports) for (const key of popular) assert.equal(clubByKey(key)?.sport, sport, key);
});

test("a followed club is the one that plays, not one with the same letters", () => {
  assert.equal(clubOf("football", { name: "Inter", shortName: "INT" })?.key, "seriea/int");
  assert.notEqual(clubOf("football", { name: "Romania", shortName: "ROU" })?.key, "seriea/rom");
  const known = sportFixtures.filter((match) => match.sport === "football").flatMap((match) => [match.home, match.away]).filter((team) => clubOf("football", team));
  assert.ok(known.length > 0, "no match has a club anybody can follow");
});

test("the coins lead on to what the player was about to do", () => {
  assert.deepEqual(nextUp("/", "cricket", fresh), { label: "Play the Daily Quiz", href: "/play/daily-quiz/cricket" });
  assert.deepEqual(nextUp("/play/guess-player", "football", fresh), { label: "Play Guess the Player", href: "/play/guess-player" });
  assert.equal(nextUp("/quiz/basketball", "football", fresh).href, "/play/daily-quiz/basketball", "the sport they were looking at");
  assert.equal(nextUp("/play/daily-quiz/football?day=1", "football", fresh).label, "Play the Daily Quiz");
  const done = only({ "football-daily-quiz": { state: "done", label: "2/5", won: false } } as never);
  const daily = nextUp("/play/daily-quiz/football", "football", done);
  assert.match(daily.label, /^Next: /);
  assert.notEqual(daily.href, "/play/daily-quiz/football");
  assert.deepEqual(playedQuiz("/play/daily-quiz/football", done), { name: "Daily Quiz", tally: "2/5" });
  assert.equal(playedQuiz("/shop", done), null);
  assert.deepEqual(nextUp("/matches/x?tab=play", "football", fresh), { label: "Back to the match", href: "/matches/x?tab=play" });
  assert.equal(nextUp("/shop?tab=coins", "football", fresh).label, "Open the Shop");
  assert.equal(nextUp("/players", "football", fresh).label, "Let's go");
});

test("the coins start at once, become 1,000, and all of them leave", () => {
  const view = { ...board, wallet: { x: 24, y: 28 } };
  assert.ok(burst < 0.5 && hits[0] < 1, "nothing to wait for or to press first");
  assert.equal(numberAt(burst + 0.1).length, 4);
  assert.ok(floorAt(0) < board.height - 120, "the podium is on the screen from the first moment");
  assert.equal(floorAt(hits[0]), floorAt(hits[1]), "the camera is still when the first one lands");
  assert.equal(numberAt(hits[0] + 0.01).filter((piece) => piece.shape === 1).length, 1);
  const end = numberAt(rested);
  assert.deepEqual(end.map((piece) => piece.shape).sort(), [0, 0, 0, 1, 2]);
  for (const piece of [...end, ...looseAt(rested, view)]) assert.ok(Math.abs(piece.x) + piece.r <= board.width / 2, "off the side of the screen");
  assert.ok(hits.every((hit, i) => i === 0 || hit > hits[i - 1]) && shown > boom && rested > shown);
  assert.equal(flyAway([...end, ...looseAt(rested, view)], leaving, view).length, 0);
  assert.deepEqual(numberAt(1.3), numberAt(1.3), "the same moment is always the same picture");
});
