# StatOz illustrations: sport grounds, quiz covers and quiz rooms

All three sets are drawn by code, in the repo, from one small kit. Nothing is
imported: no photographs, club badges, athletes or fonts.

| Set | Files | Shown on |
| --- | --- | --- |
| Sport grounds | `public/assets/backgrounds/hub/<sport>-<wide\|portrait>.svg` | Quiz hub, match covers and tickets, the prediction quiz, player pages |
| Quiz covers | `public/assets/games/quiz/<game>-<setting\|subject\|action>.svg` | Every quiz tile, through `GameScene` |
| Quiz rooms | `public/assets/backgrounds/quiz/<room>-<sport>.svg` | Behind a quiz while it is played, through `ArenaBackdrop` |

Who Are Ya (`backgrounds/who-are-ya`) and Knowledge Arena
(`backgrounds/knowledge-arena`) have their own scenes and scripts.

## Changing a drawing

The source is `scripts/illustrations`. Never edit the files in `public`.

```
node scripts/draw-illustrations.mjs            write every file that changed
node scripts/draw-illustrations.mjs --check    fail if any file is out of date
node --test tests/hub-backgrounds.test.mjs     check the files themselves
```

- `kit.mjs`: the camera (metres; x right, y up, z away), crowds and balls
- `props.mjs`, `people.mjs`: equipment, blank crests and faceless players
- `worlds.mjs`: the six sport grounds
- `covers.mjs`: the 24 quiz covers, with their movement
- `scenes.mjs`: the 16 quiz rooms

`scripts/sync-hub-backgrounds.mjs` drew the previous grounds. It is retired and
refuses to run, because it would put the old art back.

## Rules the drawings follow

- **Grounds** (night venues). The subject sits low and in the middle, so it shows
  under a centred panel. Pages fade the art themselves; do not brighten it in CSS.
- **Covers** are 220 by 160. The tile crops the right and bottom edges and prints
  the title top left, so keep the subject inside x 0–202 and y 0–140. The first
  and last frames of every layer match, so the loop never jumps.
- **Rooms** are 1440 by 960, anchored to the bottom. A phone sees only x 498–942,
  with the game over the top two thirds, so the best part sits at y 640–900.
- People have no faces and crests are blank. No text is drawn into a picture.

## Text over a room

A room shows at full strength, so text must not sit straight on it. Give a line
its own plate, as the Grid hint and the Connections "Mistakes" row have. A screen
with words all the way down, such as a result or an archive, sets `data-quiet` on
its root and the room dims behind it.

## Adding a quiz

1. Add its cover to `covers` in `covers.mjs`, under the quiz's game id.
2. Add its room to `scenes` in `scenes.mjs` as `<room>-<sport>`, and the room name
   to `QuizRoom` in `arena-shell.tsx`.
3. Pass that `room` to the quiz's frame, then run the generator.

`tests/quiz-hub.test.ts` fails if a quiz on the hub has no cover or room.
