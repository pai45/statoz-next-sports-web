# Fantasy football

Pick 11 players from the two teams in a match, stay inside 100 credits, and score points from what those players really did.

Decided by the owner on 28 December 2026: demo first (no server), simple limits plus a budget, coin entry with coin prizes, and match plus season leaderboards. The FotMob lineup builder is the reference for the pitch.

## The flow

1. A football match has a Fantasy card on its Play tab.
2. Before kick-off: choose a formation, tap a slot, pick a player. Work in progress saves itself.
3. Enter for 50 Oz. The team can be changed for free until kick-off.
4. Full time: each player's points are called out in turn, the vice-captain and captain last, then the rank, prize and XP. "Skip" goes straight to the end, and a device set to reduce motion starts there.
5. Points from every match add up on the weekly and season boards.

An edit to an entered team counts only after "Save team". Until then the match page says the last edit isn't saved, and the team that was paid for stands.

With a full team, choosing someone from the desktop list brings them on: straight away if only one player can make way, otherwise the pitch shows who can.

After full time, **Best XI** is the legal team that would have scored the most under the same rules (budget, formations, seven per team, armbands). `src/domain/fantasy/best-team.ts` works it out from every affordable combination, on the server, once per match. A tick marks players who were also in the user's team, there and on every rival's pitch.

## The pitch

`pitch-layout.ts` holds the one camera that both the drawing (`stadium.tsx`) and the players use, so a change of angle or row spacing happens there. A test checks that no two players overlap on a 320-pixel phone in any formation. The pitch needs a real height, not only a minimum, because shirts are sized from it. Players walk to their new place when the formation changes and drop in when picked; that motion is worked out from the layout, not measured.

There are no footballer photos in the app, so shirts in the clubs' colours carry the identity.

## Where it is

- `/matches/<id>#fantasy`: invitation, then the entered team, then the results.
- `/matches/<id>/fantasy`: the full-screen builder. Upcoming matches only.
- `/leaderboard?type=fantasy`: All matches, Premier League, World Cup and MLS, weekly or season. These boards run on the demo's calendar (25 August 2026), like the fixtures. A match skipped to full time joins the board for everyone at once.

Code: `src/domain/fantasy` (rules and scoring), `src/features/fantasy` (screens and saved teams), `src/mocks/fantasy` (contests and rivals), `src/features/leaderboard/fantasy-board.ts`. Tests: `npm run test:fantasy`.

## Team rules

- 11 players: 1 goalkeeper, and the outfield line the formation asks for.
- Formations: 4-3-3, 4-2-3-1, 4-4-2, 3-4-3, 3-5-2, 5-3-2, 5-4-1.
- 100 credits to spend.
- At most 7 players from one team.
- Captain scores 2x, vice-captain 1.5x. A half point rounds up, as prediction boosts do.

## Points

| Action | GK | DEF | MID | FWD |
| --- | --- | --- | --- | --- |
| Played, under 60 minutes | 1 | 1 | 1 | 1 |
| Played, 60 minutes or more | 2 | 2 | 2 | 2 |
| Goal | 10 | 6 | 5 | 4 |
| Assist | 3 | 3 | 3 | 3 |
| Shot on target | 1 | 1 | 1 | 1 |
| Chance created | 1 | 1 | 1 | 1 |
| Every 25 passes completed | 1 | 1 | 1 | 1 |
| Every 3 defensive actions | 1 | 1 | 1 | 1 |
| No goals conceded, 60 minutes or more | 4 | 4 | 1 | – |
| Every 2 saves | 1 | – | – | – |
| Penalty saved | 5 | – | – | – |
| Every 2 goals conceded | -1 | -1 | – | – |
| Yellow card | -1 | -1 | -1 | -1 |
| Red card (replaces the yellow) | -3 | -3 | -3 | -3 |
| Penalty missed | -2 | -2 | -2 | -2 |
| Own goal | -2 | -2 | -2 | -2 |

Defensive actions are tackles won, interceptions, clearances and blocks. A player who stays on the bench scores 0.

Level on points: the team that cost fewer credits ranks higher.

## Entry and prizes

- 24 entrants, 50 Oz each. 1,200 Oz comes in and 1,000 goes out: 500, 300 and 200 to the top three.
- Every entrant also earns XP equal to the team's points.
- Staking coins to win coins needs legal advice in India before coins are sold for real money. (Scoreline is free since 2 January 2027, so it no longer has this question.)

## Data

`node scripts/sync-fantasy-contests.mjs` writes `src/mocks/fantasy/contests/`. It is manual, like the match sync.

- Lineups come from ESPN's match summary and each player's figures from ESPN's per-match statistics.
- Positions come from the player directory, so a player keeps one position in every match.
- Prices come from this season's figures, scaled within each match so an average starting XI costs about 99 credits. The season figures were taken on 28 December 2026, so they include the match itself.
- Liverpool v Man City, Spurs v Aston Villa and Spurs v Arsenal are still upcoming in the app but have really been played. Their results are stored and shown only after "Skip to full time".
- Man United v Arsenal has only been played the other way round this season, so it has no contest and says line-ups are not out.
- The 23 rivals are the leaderboard's sample players. Each has a real, legal team, so their points come from the same rules.

## Before real users play each other

A server has to own the parts the browser does here: the entry deadline, the coin ledger, the results and the ranking. Results must not reach the browser before full time, and match data needs a licensed provider.
