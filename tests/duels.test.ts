// Duels with friends, the XP they and everything else pay, and the one invite.
import assert from "node:assert/strict";
import { beforeEach, test } from "node:test";

const shelf = new Map<string, string>();
Object.assign(globalThis, {
  window: {
    localStorage: { getItem: (key: string) => shelf.get(key) ?? null, setItem: (key: string, value: string) => void shelf.set(key, value), removeItem: (key: string) => void shelf.delete(key) },
    addEventListener() {}, removeEventListener() {}, setTimeout, clearTimeout,
  },
});

import { predictionStorageKey, type UserPrediction } from "@/domain/predictions";
import { duelGains, duelIdFor, endDuel, pastDuels, startDuel, tallyWith, type DuelOn, type DuelRecord, type FriendDuel } from "@/features/duels/store";
import { friendPlayedAt, friendScore, matchSides, resultOfPoints, resultOfScores, yourScore, type Score } from "@/features/duels/play";
import { dailyXpOn } from "@/features/games/daily/daily-xp";
import { dailyDaysOf, type DailyRecords } from "@/features/games/daily/daily-status";
import { inviteCoins, isAnswered, noteInviteSent, welcomeFriend } from "@/features/friends/state/referral-store";
import { readFriends, resetFriends } from "@/features/friends/state/friends-store";
import { datePaid, xpGains, xpOn, type XpGain } from "@/features/profile/state/xp-gains";
import { sportOrder } from "@/domain/sports";
import { dailyGamesFor, gameRegistry } from "@/mocks/games";
import { rivalRoster } from "@/mocks/leaderboard";
import { allMockMatchIds, matchById, quizMarkerFor, quizzesForMatch } from "@/mocks/matches";

const duelsKey = "statoz.next.sports-web.friend-duels.v1", invitesKey = "statoz.next.sports-web.invites.v1";
const daily: DuelOn = { kind: "daily", game: "football-higher-lower", day: "2027-01-02" };
const at = (day: number, hour = 12) => new Date(2027, 0, day, hour).getTime();
const won = (friend: string, when: number, on: DuelOn = daily): FriendDuel => ({ id: duelIdFor(friend, on), friend, on, startedAt: when, end: { at: when, mine: "8", theirs: "6", result: "won" } });
const saved = () => (JSON.parse(shelf.get(duelsKey) ?? "{\"duels\":[]}") as { duels: FriendDuel[] }).duels;

beforeEach(() => { shelf.clear(); resetFriends(); });

test("asking a friend twice for the same thing is one duel, and it ends once", () => {
  const duel = startDuel("jarvis", daily, 1);
  assert.equal(startDuel("jarvis", daily, 2).startedAt, 1);
  startDuel("monika", daily, 3);
  assert.deepEqual(saved().map(({ friend }) => friend), ["jarvis", "monika"]);
  endDuel(duel, { at: 5, mine: "8", theirs: "6", result: "won" });
  endDuel(duel, { at: 9, mine: "1", theirs: "9", result: "lost" });
  assert.equal(saved()[0].end?.at, 5);
});

test("what is broken in storage is left out", () => {
  shelf.set(duelsKey, JSON.stringify({ duels: [null, 3, { friend: "jarvis" }, { friend: "jarvis", startedAt: 1, on: { kind: "sky" } }, { friend: "jarvis", startedAt: 1, on: daily, end: { at: 1, result: "maybe" } }] }));
  const open = startDuel("jarvis", daily, 7);
  assert.equal(open.startedAt, 1);
  assert.equal(open.end, undefined);
  shelf.set(duelsKey, "{");
  assert.equal(startDuel("jarvis", daily, 7).startedAt, 7);
});

test("the first win of a day against each friend pays, and no other", () => {
  const other: DuelOn = { ...daily, game: "football-grid" }, record: DuelRecord = { five: [], others: [won("jarvis", at(1)), won("jarvis", at(1, 15), other), won("monika", at(1)), won("jarvis", at(2), { kind: "fantasy", matchId: "x" }), { ...won("NovaQ", at(2)), end: { at: at(2), mine: "1", theirs: "1", result: "draw" } }] };
  assert.deepEqual(duelGains(record).map(({ opponent, day, xp }) => [opponent, day, xp]), [["jarvis", "2027-01-01", 10], ["monika", "2027-01-01", 10], ["jarvis", "2027-01-02", 10]]);
  assert.deepEqual(tallyWith(pastDuels(record), "jarvis"), { won: 3, lost: 0, drawn: 0 });
  assert.deepEqual(tallyWith(pastDuels(record), "NovaQ"), { won: 0, lost: 0, drawn: 1 });
});

test("more wins, the faster time settles it, and it is even only when neither can", () => {
  const score = (points: number, spent = 0): Score => ({ points, spent, said: String(points) });
  assert.equal(resultOfScores(score(8), score(6)), "won");
  assert.equal(resultOfScores(score(5, 40), score(5, 31)), "lost");
  assert.equal(resultOfScores(score(5, 40), score(5)), "draw");
  assert.equal(resultOfPoints(150, 150), "draw");
});

test("a friend has a score in every quiz of the day, always the same one", () => {
  for (const sport of sportOrder) for (const game of dailyGamesFor(sport)) for (const { name } of rivalRoster) {
    const score = friendScore(name, game, "2027-01-02");
    assert.ok(score.points >= 0 && /^(\d+|✕)$/.test(score.said), `${name} in ${game}: ${score.said}`);
    assert.deepEqual(friendScore(name, game, "2027-01-02"), score);
  }
  const duel = { id: "jarvis|x", startedAt: 1000 };
  assert.ok(friendPlayedAt(duel) > duel.startedAt + 59_000 && friendPlayedAt(duel) < duel.startedAt + 301_000);
});

test("a match duel asks both the same questions, and gives nothing away before the start", () => {
  for (const id of allMockMatchIds) {
    const match = matchById(id)!;
    if (match.sport === "tennis") continue;
    for (const quiz of quizzesForMatch(match)) {
      const entry = { matchId: id, quizId: quiz.id, answers: Object.fromEntries(quiz.questions.map((question) => [question.id, 0])) } as unknown as UserPrediction;
      const sides = matchSides("jarvis", match, quiz, entry, quizMarkerFor(match));
      assert.equal(sides.asks.length, quiz.questions.length);
      for (const ask of sides.asks) {
        assert.ok(ask.label && ask.mine && ask.theirs.said, `${id} ${quiz.id} ${ask.id}`);
        if (match.status === "scheduled") assert.equal(ask.mine.points + ask.theirs.points, 0);
      }
      for (const side of ["mine", "theirs"] as const) assert.equal(sides[side], sides.asks.reduce((sum, ask) => sum + (ask[side]?.points ?? 0), 0));
    }
  }
});

const gain = (id: string, xp: number, more: Partial<XpGain> = {}): XpGain => ({ id, name: id, kind: "predictions", xp, ...more });

test("XP goes on the day it was earned, and what was there before on the day of its match", () => {
  const first = datePaid({}, [gain("a", 100, { played: "2026-12-30" }), gain("quiz", 20, { day: "2027-01-01" }), gain("cards", 5)], "2027-01-02", true);
  assert.deepEqual(first, { a: [["2026-12-30", 100]], cards: [["", 5]] });
  const more = datePaid(first, [gain("a", 160, { played: "2026-12-30" }), gain("cards", 5)], "2027-01-02", false);
  assert.deepEqual(more.a, [["2026-12-30", 100], ["2027-01-02", 60]]);
  assert.deepEqual(datePaid(more, [gain("a", 170)], "2027-01-02", false).a, [["2026-12-30", 100], ["2027-01-02", 70]]);
  assert.equal(datePaid(more, [gain("a", 160)], "2027-01-03", false), more);
  assert.deepEqual(xpOn([gain("a", 160), gain("quiz", 90, { day: "2027-01-02" })], more, "2027-01-02").map(({ id, xp }) => [id, xp]), [["quiz", 90], ["a", 60]]);
});

test("everything that paid adds up to the total, with nothing twice", () => {
  const records = { quiz: { bySport: {} }, guess: { version: 2, bySport: {}, settled: [] }, bingo: null, whoAreYa: { bySport: {} }, grid: { days: {} }, higherLower: { bySport: {} }, connections: { days: {} } } as unknown as DailyRecords;
  const quiz = quizzesForMatch(matchById("epl_liv_mci")!), predictions = Object.fromEntries(quiz.map((one, index) => [predictionStorageKey("epl_liv_mci", one.id), { matchId: "epl_liv_mci", quizId: one.id, answers: {}, rewardEarned: 100 + index } as unknown as UserPrediction]));
  const gains = xpGains({ daily: records, arenaXp: 30, predictions, fantasy: { m: { result: { xp: 40 } } } as never, duels: { five: [], others: [won("jarvis", at(1))] }, cardsXp: 7 });
  const paid = Object.values(predictions).reduce((sum, { rewardEarned }) => sum + rewardEarned, 0) + 30 + 40 + 10 + 7;
  assert.equal(gains.reduce((sum, { xp }) => sum + xp, 0), paid);
  assert.equal(new Set(gains.map(({ id }) => id)).size, gains.length);
  for (const sport of sportOrder) for (const game of dailyGamesFor(sport)) { assert.deepEqual(dailyDaysOf(records, game), []); assert.equal(dailyXpOn(records, game, "2027-01-02"), 0); assert.equal(yourScore(records, game, "2027-01-02"), null); assert.ok(gameRegistry[game].href); }
});

test("the first invite is answered once, a minute later, and pays once", () => {
  const sent = () => JSON.parse(shelf.get(invitesKey) ?? "{}");
  noteInviteSent(1000);
  noteInviteSent(99_000);
  assert.equal(sent().sentAt, 1000);
  assert.equal(isAnswered(sent(), 30_000), false);
  assert.equal(isAnswered(sent(), 62_000), true);
  assert.equal(isAnswered({}, 62_000), false);
  welcomeFriend("Titan");
  welcomeFriend("rocky");
  assert.deepEqual(readFriends().friends, ["Titan"]);
  assert.equal(isAnswered(sent(), 62_000), false);
  assert.equal(inviteCoins, 500);
  const paid = [...shelf].filter(([, value]) => value.includes("friend-joined"));
  assert.equal(paid.length, 1, "the coins are in the wallet's own record");
});
