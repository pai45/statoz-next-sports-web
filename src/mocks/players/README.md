# Player snapshot

Static demo data captured 28 December 2026. No sync on page load, build or schedule. Each row in espn.json is one athlete keyed by sport and ESPN ID. Team membership can differ by competition. Missing stats mean unavailable.

- ESPN site API v2 team rosters for soccer/eng.1, soccer/esp.1 and basketball/nba, using the 70 team IDs in the local league snapshots. Football stats use roster statistics splits.
- ESPN common v3 basketball/nba/statistics/byathlete for the 2026–27 regular season (season 2027, season type 2). Totals mapped by category name and stat name. Some players only appear on the roster.
- Existing card-game league and F1 snapshots supply IPL season data, championship standings and earlier player records. The older league hubs and leaders reflect their own capture dates.
- Existing ESPN match packs supply match dates, per-match lines and ATP details. Partial games are flagged. ESPN basketball summary box scores for events 401909452, 401909453, 401859967 and 401857207 supplied the player IDs in box-ids.json. Names in that file are scoped to the specific match.
- ESPN cricket/8048 summary rosters from all 74 IPL 2026 fixtures add playing styles and batting and bowling lines. Only matches with a local report have links.
- The lineup review added ESPN athlete IDs to football, basketball and cricket match rosters. Eight ESPN soccer summaries supplied IDs for reserves and a replay, including 47 additional footballers. Players listed only on the bench have no inferred appearance or match stats.
- Portraits use the local StatOz collection. Players without matching art use initials.


## Second pass, 28 December 2026

`scripts/fetch-player-data.mjs` downloads ESPN responses into a cache folder and `scripts/build-player-data.mjs` folds them into espn.json. Both are manual. Run the football job before the lineups job. `scripts/build-player-thumbs.mjs` makes the portrait copies in public/assets/players: 144px `thumbs` for lists and 640px `photos` for the large ones. Run it after adding players, or their pages load the full art.

- Season logs come from ESPN common v3 athlete gamelogs. Only the current season of the league on the profile is kept: ESPN returns a cup or an old season for players yet to appear.
- ESPN's football log also lists matches spent on the bench. A row with no recorded action counts only when the match lineup shows the player started or came on.
- Matches the app still shows as live or upcoming are left out, so the log never reveals their result.
- When a log is newer than the season table, totals are recalculated from the log. NBA averages come from regular-season games.
- League places need a full league of players. NBA places need at least half the games of the busiest player.
- Added: Messi, Ronaldo, Salah, Neymar, and seven international cricketers with biography only. ESPN has no cricket career figures by format.
- Football portraits match on full name and country. Doncic and Curry wear a club shirt because their art does not look like them.

## Third pass, 28 December 2026

- Season detail for Premier League, La Liga and other league footballers comes from ESPN core v2 season statistics, and for the NBA from the same source. It is used only when ESPN's appearance count agrees with the profile. 54 footballers, mostly in MLS, and 8 NBA players keep the basic figures.
- `line` on a match row holds its figures. Over a season they add up to the totals, except where the app still shows one of the player's matches as live.
- career.json holds seasons, clubs, competitions, national teams and NBA honours. Football seasons are league matches only. Run `clubs-football` after `career-football`: it asks for each club separately, because a season with two clubs is otherwise merged.
- `competitions` covers ESPN's current period, so the summer World Cup sits beside the league season.
- Formula 1 results stop at the Italian Grand Prix, where the standings in the app stop. The Dutch Grand Prix is left out because the app still shows it as upcoming.
- Places and strengths compare a player with the same position in the same league, and need enough minutes or games. They are worked out in src/domain/players/standing.ts, not downloaded.
- Not in the sources: match ratings, market value and contracts.

## Cricket records, 29 December 2026

cricket.json holds men's international, ICC, league and domestic records. Only the server reads it.

- Match figures come from [Cricsheet](https://cricsheet.org), under the Open Data Commons Attribution licence. The licence asks for that credit, so the Cricsheet link at the foot of the cricket player pages must stay.
- ESPN scorecards fill the matches Cricsheet lacks. ESPN also supplies names, countries, roles and styles.
- Test, ODI and T20I careers start from the dated totals in each player's Wikipedia infobox, and later matches are added. Older careers can lack balls faced, fours or sixes. A missing figure stays missing and nobody leads on it.
- ICC rankings are the top tens on 22 December 2026.
- Career lists cover the players in the app, not everyone who has played. Averages need 1,000 runs or 2,000 balls in Tests, 1,000 of either in ODIs and 500 of either in T20Is.
- Not in the sources: the Ranji Trophy. Women's cricket has not been added.

To rebuild, choose a cache folder outside the repo, put Cricsheet's all_male_json.zip and its people.csv register in it, and run these in order from `scripts/cricket-records/`, each with the folder as its argument:

1. `read-matches.mjs`
2. `fetch.mjs rankings`
3. `who.mjs`
4. `fetch.mjs bios`, `fetch.mjs careers` and `fetch.mjs scorecards`, which also takes the ESPN matches to fetch as `<league>/<event>`
5. `build.mjs`

`scopes.mjs` lists the competitions and which matches count. Tournament editions from ESPN are listed by match ID in `store.mjs`.

## Matches the app shows as live, 30 December 2026

Mumbai Indians v Chennai Super Kings (fixture 1496576) replays ESPN event 1529287 up to the tenth over of the chase. Its 24 players carry one row for it, marked `partial`, with their figures up to that point. The finished match's row was taken out, because it gave the result away.

## Maps, careers and trophies, 31 December 2026

The profile page draws these. Only the server reads the files; a profile carries its own share of them.

- maps.json holds where a player was on the ball this season: a heat map of 36 by 24 cells, every shot, minutes and position by match, and starts by position. It comes from ESPN's play feed. Turkey and Saudi Arabia have no feed. Some MLS matches only have text, so they give shots but no touches, and a map says how many matches or shots it covers.
- Expected goals appear only when every shot of the season was measured.
- honours.json holds league matches and goals by club, caps and trophies for footballers, from Wikipedia. A player is matched by ESPN number or by birth date and name, and left out when the article does not name their club. Only figures and names are taken, never article text, and the page shows no source line.
- career.json was corrected for seasons played in stages: ESPN's table keeps only the last stage, so Messi had no goals in 2026. MLS counts second assists, which are taken out.
- mls.json holds MLS season detail and everyone else in the league, so MLS players are ranked against a whole league. clubs.json holds the code and colours of every club a career names.
- "Shoots with" comes from the shots of the season, not from a biography.

To rebuild, choose a cache folder outside the repo and run these in order: `build-player-data.mjs`, `player-seasons.mjs`, `player-honours.mjs`, `player-leagues.mjs`, `player-maps.mjs`. The last three take `fetch` and then `build` before the folder.

## How pages load it

- `/players-data/<name>.json` is built from these files by src/app/players-data/[file]/route.ts: one list of people, one file a sport or cricket competition, and the rankings.
- Lists and comparisons download the file they need once a visit. Profiles have their figures in the page.
