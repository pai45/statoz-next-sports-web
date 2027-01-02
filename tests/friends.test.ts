// Two people are friends when both have said so: a request first, then a yes from the other side.
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { beforeEach, mock, test } from "node:test";

const shelf = new Map<string, string>();
Object.assign(globalThis, {
  window: Object.assign(new EventTarget(), {
    localStorage: { getItem: (key: string) => shelf.get(key) ?? null, setItem: (key: string, value: string) => void shelf.set(key, value), removeItem: (key: string) => void shelf.delete(key) },
    sessionStorage: { getItem: () => null, setItem() {}, removeItem() {} },
    // Looked up at the moment of the call, so the test's own clock is the one that runs.
    setTimeout: (run: () => void, after: number) => setTimeout(run, after), clearTimeout: (id: number) => clearTimeout(id),
  }),
  StorageEvent: class extends Event { key: string | null; constructor(type: string, { key }: { key: string | null }) { super(type); this.key = key; } },
});
const noon = new Date(2027, 0, 2, 12).getTime(), day = 86_400_000;
mock.timers.enable({ apis: ["setTimeout", "Date"], now: noon });

const { signInLocal, signOut } = await import("../src/features/auth/state/auth-session");
const { answerRequest, answersAt, askFriend, becomeFriends, cancelRequest, friendshipWith, readFriends, removeFriend, resetFriends } = await import("../src/features/friends/state/friends-store");

const key = "statoz.next.sports-web.friends.v1";
const stands = (name: string) => friendshipWith(readFriends(), name);
/** What another tab, or the next visit, makes of what is written down. */
const again = () => window.dispatchEvent(new StorageEvent("storage", { key }));
/** Somebody who has not asked you. */
const other = () => ["Titan", "Ghost"].find((name) => stands(name) === "none")!;

beforeEach(() => { signOut(); shelf.clear(); resetFriends(); mock.timers.setTime(noon); signInLocal("maya@example.test"); });

test("adding somebody only sends a request, and they are a friend once they say yes", () => {
  const name = other();
  askFriend(name);
  askFriend(name);
  assert.equal(stands(name), "sent");
  assert.deepEqual([readFriends().friends, readFriends().sent], [[], [{ name, at: noon }]]);

  mock.timers.tick(29_000);
  assert.equal(stands(name), "sent", "not while you are still looking at the button");
  mock.timers.tick(61_500);
  assert.equal(stands(name), "friends", "the page hears of it by itself");
  assert.deepEqual([readFriends().friends, readFriends().sent, readFriends().since], [[name], [], { [name]: answersAt({ name, at: noon }) }]);
});

test("an answer that came while you were away is there on the next visit", () => {
  const name = other();
  shelf.set(key, JSON.stringify({ version: 1, friends: ["Blaze"], sent: [{ name, at: noon - day }] }));
  again();
  assert.deepEqual(readFriends().friends, ["Blaze", name]);
  again();
  assert.deepEqual(readFriends().friends, ["Blaze", name]);
});

test("a request can be taken back, and then no answer comes", () => {
  const name = other();
  askFriend(name);
  cancelRequest(name);
  assert.equal(stands(name), "none");
  mock.timers.tick(5 * 60_000);
  assert.deepEqual(readFriends().friends, []);
});

test("somebody who asks you is a friend when you accept, whichever button you press", () => {
  for (const accept of [(name: string) => answerRequest(name, true), askFriend, becomeFriends]) {
    shelf.delete(key);
    again();
    const [name, ...more] = readFriends().received;
    assert.deepEqual(more, [], "one at a time");
    assert.equal(stands(name), "asked");
    assert.deepEqual(readFriends().friends, []);
    accept(name);
    assert.deepEqual([readFriends().friends, readFriends().sent, readFriends().received], [[name], [], []]);
  }
});

test("turned down, they are no friend and do not ask again; somebody else may the next day", () => {
  const [name] = readFriends().received;
  answerRequest(name, false);
  assert.deepEqual([stands(name), readFriends().friends, readFriends().received], ["none", [], []]);
  mock.timers.setTime(noon + day);
  again();
  const [next] = readFriends().received;
  assert.ok(next && next !== name);
  // You can still ask them yourself.
  askFriend(name);
  assert.equal(stands(name), "sent");
});

test("only somebody who asked can be accepted", () => {
  const name = other(), before = readFriends();
  answerRequest(name, true);
  assert.deepEqual(readFriends(), before);
});

test("the one who asks stays the same while you ask, add and remove others", () => {
  const { received } = readFriends(), name = other();
  becomeFriends(name);
  assert.deepEqual(readFriends().received, received);
  removeFriend(name);
  assert.deepEqual([stands(name), readFriends().received], ["none", received]);
  askFriend(name);
  assert.equal(stands(name), "sent", "friends again takes a new request");
  assert.deepEqual(readFriends().received, received);
});

test("friends from before requests are still friends, and a damaged record does no harm", () => {
  shelf.set(key, JSON.stringify({ version: 1, friends: ["jarvis", "jarvis", 3, "monika"] }));
  again();
  assert.deepEqual([readFriends().friends, readFriends().sent, readFriends().since], [["jarvis", "monika"], [], {}]);
  shelf.set(key, JSON.stringify({ friends: "jarvis", since: [1], sent: [null, { name: 3 }, { name: "Volt" }], answered: {} }));
  again();
  assert.deepEqual([readFriends().friends, readFriends().sent], [[], []]);
  shelf.set(key, "{");
  again();
  assert.deepEqual(readFriends().friends, []);
});

test("a guest has no requests, and yours wait for you when you come back", () => {
  const name = other(), { received } = readFriends();
  askFriend(name);
  signOut();
  assert.deepEqual([readFriends().friends, readFriends().sent, readFriends().received], [[], [], []]);
  mock.timers.tick(5 * 60_000);
  assert.deepEqual(readFriends().friends, [], "the answer is not the guest's");
  signInLocal("maya@example.test");
  assert.deepEqual([readFriends().friends, readFriends().received], [[name], received]);
});

test("no button makes a friend without a request", () => {
  const src = new URL("../src/", import.meta.url);
  const users = readdirSync(src, { recursive: true, encoding: "utf8" }).filter((file) => /\.tsx?$/.test(file) && /\b(becomeFriends|addFriend|toggleFriend)\b/.test(readFileSync(new URL(file.replaceAll("\\", "/"), src), "utf8"))).map((file) => file.replaceAll("\\", "/"));
  // The store, its public list, and the invite somebody came in on.
  assert.deepEqual(users.sort(), ["features/friends/index.ts", "features/friends/state/friends-store.ts", "features/friends/state/referral-store.ts"]);
});
