# Match Stats Feature

This is the implementation reference for a StatOz match detail: the page itself,
the shared report contract, every supported sport, the current demo-data
pipeline, and the rules to follow when adding a new stat surface or live
provider data.

## Scope and entry point

```text
/matches/[matchId]
  Match | Play | Stats               football, basketball, cricket
  Race  | Play | Stats               motorsport
  PREDICT | PICKS | TOPS | STATS     tennis
```

`src/app/(platform)/matches/[matchId]/page.tsx` resolves a `SportMatch` and
its `MatchDetailData`, and its `pages` map picks the page by sport. That map is
the only sport switch for the new pages. Tennis has no entry and keeps the
older `MatchTabsView`, which mounts `MatchScoreboard` on `STATS`.

| Sport | Page | Current data level |
| --- | --- | --- |
| Football | `FootballMatchPage` | ESPN packs |
| Basketball | `BasketballMatchPage` | ESPN packs |
| Cricket | `CricketMatchPage` | ESPN packs |
| Motorsport | `RaceMatchPage` | ESPN weekends for Formula 1; name and time only for IndyCar |
| Tennis | generic `MatchScoreboard` view | ESPN results for finished matches; deterministic demo report otherwise |

## User experience

The three tabs are in the URL and each one opens at its top. The page opens on
Play before the start and on the first tab after it. The old links `#predict`,
`#picks`, `#tops`, `#stats`, `#weekend-schedule` and football's `#fantasy` still
work: `matchViewFromHash` in `stats-presentation.ts` maps them.

- Words are kept short on purpose: each fact is shown in one place, a colour or
  an icon replaces a caption where it can, and the full wording stays in the
  labels screen readers use. No text is smaller than 10px.
- A panel is only there when its data is. Missing data is never invented to fill
  a section.
- There is no ball-by-ball or play-by-play text. Football keeps its commentary
  behind a switch.
- Player names link to `/matches/[matchId]/players/[playerId]`, or to the player
  directory, when that page exists.
- Kick-off times are in the reader's own time zone.

## Composition and data flow

```text
SportMatch
  -> matchDetailFor(match)
  -> buildMatchDetail(match, sport config)
  -> buildReport({ match, seed, stats, scoreRows })
  -> applyEspnPack, and the race report for a Formula 1 weekend
  -> MatchDetailData.scoreboard
  -> the sport's page (tennis: MatchTabsView -> MatchScoreboard)
```

The owner of the data assembly is
`src/mocks/matches/details/index.ts`. It first builds a stable detail package
from the sport's `DetailConfig`, then `applyEspnPack` (`espn.ts`) lays the ESPN
pack for that fixture over it. Without a pack it returns at once, so it cannot
overwrite another fixture's report. A Formula 1 weekend also gets
`scoreboard.race` from `f1.ts`.

The fallback builder uses `stableSeed(match.id + ":scoreboard")`. This gives
demo fixtures repeatable statistics and traces across renders. It is a demo
mechanism, not a provider-data strategy; production data should populate the
same domain contract directly.

## Shared scoreboard contract

The canonical UI contract is `MatchDetailScoreboard` in
`src/domain/matches/detail.ts`. A report always contains these baseline fields:

| Field | Purpose |
| --- | --- |
| `facts` | Simple fixture facts retained for general match detail use |
| `stats` | Home/away comparison metrics; each carries display text and numeric values for the split bar |
| `timeline` | Structured key events |
| `commentary` | Ordered play-by-play entries |
| `homeLineup`, `awayLineup` | Starters, substitutes, formation, and confirmation state |
| `scoreRows` | Sport-specific period, set, phase, or session comparisons |
| `pulse` | Leading report metric, state label, optional movement, and compact supporting metrics |
| `intel` | Competition, season, venue, attendance, facts, and optional result note |

Optional fields add sport depth without widening every view:

| Field | Used by |
| --- | --- |
| `trace` | Football momentum and generic reports |
| `flow` | Basketball: the score after every basket, for the lead graph and key moments |
| `worm` | Cricket: runs ball by ball and the wickets, for the header graph |
| `shots`, `basketballShots` | Shot maps |
| `leaders`, `boxScore` | Basketball leaders and box score |
| `innings` | Cricket scorecard and wickets |
| `topStats`, `statGroups` | The three figures on the first tab, and the groups on Stats |
| `form`, `table`, `preview` | Last five, league table, and whether an upcoming match has a real preview |
| `players` | Player links and player stats |
| `sessions`, `driverStandings` | Generic motorsport facts |
| `race` | Formula 1 race report |

The supporting domain types live in `src/domain/matches/report.ts` and
`src/domain/matches/race.ts`. Keep the contract presentation-oriented: values
such as `home` and `away` are formatted display strings, while `homeValue` and
`awayValue` are numeric values used for comparison geometry.

## The shared match page

`src/features/matches/match-page/` holds one page for all four sports.
`match-page.tsx` owns the header, your plate, the tabs and the Play tab. A sport
passes `SportParts`: its `Header`, `MatchTab` and `StatsTab`, and optionally the
first tab's name, a slim score for the sticky bar and its two colours.

| Part | Content |
| --- | --- |
| Header (`hero.tsx`, `graph.tsx`) | League, day, score or start time, and the match's own graph with the player's settled answers on it |
| Your match (`your-match-strip.tsx`) | How the player's own answers are doing, and the next thing to do. If they missed the match, the next one to play (`nextMatchToPlay`) |
| Match or Race | What happened, the leaders, three top stats, form, the way into Match Circle. Before the start: position and form |
| Play (`play-tab.tsx`) | The quizzes, the picks and the top three. Football adds fantasy |
| Stats | Tables and figures, one team or one group at a time |

There are five kinds of card:

- The Scoreline card (`src/features/scoreline`), gold, one line above the
  covers on a football match. It shows your score and opens the full screen
  where it is set. It is free and not part of a quiz.
- Game covers (`covers.tsx`) for anything else you can play: violet the free
  quizzes, lime fantasy, steel the board. They follow the Quiz tab's box art,
  with art made from this match. A cover shows medals and never lists the
  quiz's questions. A
  game still to play has one button; one already played is tapped anywhere and
  has no footer.
- Pick tickets (`picks.tsx`), on their own line under the covers and the same on
  the home page and the Picks pages. The answers stand side by side, so a pick
  with two answers is the same size as one with three or four. The stub holds
  the coins in play, the start or the state, the way to the pick's own page and,
  once it is settled, "Claim", "Refund" or "Result". A ticket brings its own size
  (216px, two across on a phone); `--ticket` on a parent changes it.
- Scoreboard panels (`parts.tsx`, `figures.tsx`, `shot-map.tsx`) for match
  facts, edged in both team colours. `sideColors` (`colors.ts`) swaps in a
  team's second colour when the first is black or too close to the other side's.
- The gold plate for the player's own answers.

Picks are bought and claimed on the Play tab itself, and the full leaderboard
and fantasy views open inside it.

### Marking the quizzes

`quizMarkerFor(match)` (`src/mocks/matches/quizzes`) marks every question from
the match's own data, live or finished: `football-marking.ts`,
`basketball-marking.ts`, `cricket-marking.ts` and `race-marking.ts` in
`src/domain/predictions`, on the shared rules in `marking.ts`. A question the
data cannot decide is void and scores nothing.

## Football

`match-page/football/`. The Match tab has goals and red cards, with the
commentary behind a switch. Stats has the line-ups on a pitch, shot maps, team
stats and the league table.

- `lineupRows` (`src/domain/matches/lineup-rows.ts`) places players by their
  role, not by list order. A feed's formation places are shirt tradition.
- When the event log doesn't add up to the score, the marking doesn't use it.

### Real data and picks for the demo's match days

`scripts/sync-espn-matches.mjs` holds the list of matches backed by ESPN. An
`attach` entry keeps the app's own match id and kick-off and takes the rest from
the ESPN match; `codes` maps ESPN's team codes to the app's.

- `epl_cfc_new` replays last season's match (14 March 2026) up to the 67th
  minute, with last season's squads. Once this season's match has been played on
  3 January 2027, change its event to `401879183` and run the script for that id.
- Players without a page in the player directory carry `noProfile`, which hides
  the profile link.
- ESPN's older matches store positions on another scale (`onPitch` converts
  them) and log too few events to count touches, so that row is left out.
- The tennis matches still to finish have no ESPN source and keep generated data.

`src/mocks/picks/match-day.ts` holds the coin picks for every match from
yesterday to tomorrow. The chances are made up. Finished matches settle from
their own score. `tests/match-day-picks.test.ts` fails if a match in that window
has no pick on who wins.

## Basketball

`match-page/basketball/`

| Tab | Content | Required data |
| --- | --- | --- |
| Header | Who led and by how much, with each side's biggest lead | `flow` |
| Match | Scoring runs and the late changes of lead (`gameMoments` in `game.ts`), quarters, leaders, three top stats, form | `flow`, `scoreRows`, `leaders`, `topStats`; `form` is optional |
| Stats | Box score one team at a time, a half court of shots for each side, team stats, league table | `boxScore`; `basketballShots`, `statGroups` and `table` are optional |

ESPN's play-by-play does not place every shot, so the count on a shot map is the
published one, from the `FIELD GOALS` fact in `intel`. The three-point line
follows the league, NBA or WNBA.

## Cricket

`match-page/cricket/`

| Tab | Content | Required data |
| --- | --- | --- |
| Header | Both innings, what is still needed or the result, and both run curves with the wickets | `worm`, `innings` |
| Match | Wickets of both innings side by side (one at a time on a phone), leaders, three top stats | `innings`, `topStats` |
| Stats | Scorecard an innings at a time, team stats, league table | `innings`; `statGroups` and `table` are optional |

An over is `legalBalls / 6`, not decimal base-10 arithmetic. Supply raw overs
such as `3.4` and integer runs and balls; do not precompute a decimal over value.

## Tennis

Renderer: generic `MatchScoreboard` view

| Section | Content | Required data |
| --- | --- | --- |
| Sets | Pulse, match intel, set-by-set rows, games-won trace, team comparisons, timeline | baseline fields; `trace` optional |
| Lineup | Generic pitch/lineup display | both lineups |
| Commentary | Ordered play-by-play | `commentary` |

The tennis report reads `match.tennisSets` when it is available. It calculates
sets won and total games from those values, then plots games won per set. The
generic configuration lists aces, winners, break points, and first serve.

Tennis intentionally has no dedicated scorecard or player-level renderer yet.
The current generic lineup fallback is presentation debt, not a tennis model.
When richer tennis data arrives, add a `TennisStatsView` and keep the common
scoreboard contract rather than overloading `MatchPitchView` further.

## Motorsport and F1

`match-page/race/`

| Tab | Content | Required data |
| --- | --- | --- |
| Header | The circuit's outline behind the name and the start time, and the first three under it once there is an order | `MotorsportWeekend.track`; `race` |
| Race | The race in four facts, the starting grid or the live order; the weekend's sessions; the track in four figures, with a link to its map | `race`, the weekend |
| Stats | Results by session, and the championship | `race` |

- The outlines are the `*-line.svg` files in `public/assets/motorsport`.
- The Dutch weekend is under way in the demo, with first practice run.
  `scripts/sync-f1-weekend.mjs` writes it. The other weekends come from the
  card_game tool named in `sync-espn-matches.mjs`.
- IndyCar has no race report, so its page shows the name, the time, the circuit
  and the games.
- ESPN's session classifications have no lap-by-lap or sector telemetry. The page
  does not estimate it.

## Data ownership

| Responsibility | Location |
| --- | --- |
| Public match-detail routing | `src/app/(platform)/matches/[matchId]/page.tsx` |
| Match page, four sports | `src/features/matches/match-page/` |
| Tennis page | `src/features/matches/components/match-tabs-view.tsx`, `match-scoreboard.tsx`, `match-stats-shell.tsx` and `match-report-parts.tsx` |
| Quiz marking | `src/domain/predictions/*-marking.ts` |
| Domain contracts | `src/domain/matches/detail.ts`, `report.ts`, and `race.ts` |
| Generic demo report generation | `src/mocks/matches/details/shared.ts` and `report.ts` |
| Per-sport demo defaults | `src/mocks/matches/details/{football,basketball,cricket,tennis,motorsport}.ts` |
| ESPN packs | `src/mocks/matches/details/espn.ts`, from `src/mocks/snapshots/espn/` |
| Formula 1 reports | `src/mocks/matches/details/f1.ts` |

Snapshots are fixture-owned mock data. Before changing their contents or
changing an adapter that changes fixture meaning, follow
`.codex/skills/statoz-mock-data/SKILL.md`.

## Availability and correctness rules

- Do not infer provider facts that were not supplied. Leave the panel out, or
  use an em dash inside a table.
- Keep display strings separate from comparison numbers. A value such as
  `52.4%` needs a numeric `52.4`; strings that cannot be compared should not
  be sent to a comparison bar.
- Trace `ticks`, `home`, and `away` arrays must have matching lengths. Marker
  indices refer to the arrays after any sport-local slicing.
- Team side must be consistently `home` or `away` in timelines, lineups,
  player dossiers, traces, shots, innings, and race data.
- Player dossier IDs must match the route ID used by the player detail page.
- Optional arrays should be omitted or empty when data is unavailable; views
  already contain appropriate empty states.
- Keep the `STATS` tab browser-only interactions inside client components.
  Domain contracts and mock adapters remain framework-agnostic TypeScript.

## Extending the feature

### Add or replace data for an existing sport

1. Map provider data into `MatchDetailScoreboard`, using existing domain
   primitives wherever possible.
2. Add an adapter in `src/mocks/matches/details/` or, for a live integration,
   a server-owned repository/adapter that returns the same contract.
3. Apply it in `matchDetailFor` only for fixtures it owns.
4. Confirm every optional surface has data or deliberately exercises its empty
   state.
5. Test the matching `STATS` tab at desktop and mobile sizes.

### Add a sport to the match page

1. Add sport-specific report types to `src/domain/matches` only when the data
   cannot be expressed by the existing scoreboard fields.
2. Add a folder to `src/features/matches/match-page/` with a header, a first tab
   and a stats tab, built from the shared panels.
3. Add the page to the `pages` map in the route.
4. Add its marking to `src/domain/predictions` and to `quizMarkerFor`.
5. Add tests for data-present and data-absent states to
   `tests/match-page.test.tsx`.

## Verification checklist

- Open a live, a finished and a scheduled fixture for each sport and go through
  every tab. Scheduled fixtures should show no invented events.
- Confirm comparison bars reflect the numeric values and team colors match
  the fixture identity.
- Answer a quiz, open a pick, and reveal a finished quiz.
- Check phone, tablet and desktop widths: no sideways scrolling, and no text
  under 10px.
- Run the relevant lint/build checks after TypeScript or UI changes. This
  document itself has no runtime impact.
