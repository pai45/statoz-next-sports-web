// Two of the page rules in docs/sports-web-design-patterns.md that a script can hold:
// no "// CODE WORDS" over a page, and no link to a page that is not there.
// The lists are what was left on 1 January 2027. They may get shorter, never longer.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const src = fileURLToPath(new URL('../../src/', import.meta.url));

const slashed = new Set([
  'features/cards-decks/components/deck-editor.tsx',
  'features/cards-decks/components/deck-locker.tsx',
  'features/friends/components/friend-request-sent.tsx',
  'features/friends/components/friends-arena.tsx',
  'features/friends/components/referral-screen.tsx',
  'features/games/components/game-launcher.tsx',
  'features/games/penalty-shootout/components/kick-phase.tsx',
  'features/games/penalty-shootout/components/lineup-phase.tsx',
  'features/games/pitch-duel/components/pitch-duel-how-to.tsx',
  'features/games/shared/components/match-chrome.tsx',
  'features/games/shared/components/matchmaking/game-matchmaking-view.tsx',
  'features/how-to-play/data/guides.ts',
  'features/how-to-play/data/quiz-guides.ts',
  'features/how-to-play/types.ts',
  'features/matches/components/match-search-screen.tsx',
  'features/profile/components/all-cards-screen.tsx',
  'features/profile/components/loadout-card.tsx',
  'features/profile/components/talk-to-statoz.tsx',
  'features/profile/data/support-channels.ts',
]);

const missing = new Set([
  // From the lobbies of the arcade games, which Sports does not open.
  '/decks', '/decks/football', '/decks/cricket', '/decks/basketball', '/decks/tennis',
]);

function* files(dir, pattern) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) yield* files(full, pattern);
    else if (pattern.test(entry.name)) yield full;
  }
}
const named = (file) => path.relative(src, file).replaceAll('\\', '/');
const code = [...files(src, /\.tsx?$/)].map((file) => [named(file), fs.readFileSync(file, 'utf8')]);

test('no new page speaks in "// CODE WORDS"', () => {
  const found = code.filter(([, text]) => /["'`]\/\/ /.test(text)).map(([file]) => file);
  assert.deepEqual(found.filter((file) => !slashed.has(file)), []);
  assert.deepEqual([...slashed].filter((file) => !found.includes(file)), [], 'clean now: take it off the list');
});

test('every fixed link leads to a page', () => {
  const routes = [...files(path.join(src, 'app'), /^page\.tsx$/)].map((file) => {
    const parts = named(path.dirname(file)).split('/').slice(1).filter((part) => !part.startsWith('('));
    return new RegExp(`^/${parts.map((part) => (part.startsWith('[...') ? '.+' : part.startsWith('[') ? '[^/]+' : part)).join('/')}$`);
  });
  const dead = new Map();
  for (const [file, text] of code) {
    for (const [, to] of text.matchAll(/(?:\bhref[=:]\s*\{?|\b(?:push|replace|redirect)\()\s*["'](\/[^"'?#]*)(?=["'?#])(?!["']\s*\+)/g)) {
      const at = to.length > 1 ? to.replace(/\/$/, '') : to;
      if (!routes.some((route) => route.test(at))) dead.set(at, [...(dead.get(at) ?? []), file]);
    }
  }
  assert.deepEqual([...dead].filter(([to]) => !missing.has(to)), []);
  assert.deepEqual([...missing].filter((to) => !dead.has(to)), [], 'there now: take it off the list');
});
