# Player discovery review · 28 December 2026

## How fans reach a player

The public [Newcastle–Manchester City match](https://www.fotmob.com/matches/manchester-city-vs-newcastle-united/2waqez?player=737066) connects a scorer, a place on the pitch and a substitute row to player records. Following the links for Haaland on the pitch and Willock on the bench resolves to their individual profiles. The [Manchester City squad](https://www.fotmob.com/teams/8456/squad/manchester-city) groups players by position and links Haaland to the same profile. It also offers search and team player statistics.

[Haaland’s profile](https://www.fotmob.com/players/737066/erling-haaland) gives the player a durable identity. Club, shirt, nationality and role are visible alongside a follow control. A match list links performance back to individual fixtures. A season view, position-relative traits and shot locations support deeper analysis. The [Premier League hub](https://www.fotmob.com/leagues/47/stats/premier-league) separates player statistics from team statistics.

This review covers public web pages and their link destinations. It does not assume native app behaviour or authenticated personalisation. FotMob is a UX reference only. StatOz uses local ESPN snapshots.

## Phase 1 decisions

| Fan task | StatOz decision | Acceptance criterion |
| --- | --- | --- |
| Find someone in a fixture | Give every ESPN lineup entry an athlete ID, including unused substitutes. | Both teams, starters and substitutes lead to the correct sport and ID. |
| Check today's contribution | Keep the football quick view, show the full profile action alongside the identity and report only recorded match data. | An absent stat line never blocks the profile. A missing appearance field never implies a player was unused. |
| Resume the match | Restore the report section and football side when returning from a player. | An away substitute remains reachable on Back. |
| Browse a squad | Keep the team roster, filtered league directory and universal search as complementary routes. | The same athlete always has the same profile URL. |
| Understand missing data | Distinguish a roster entry from a recorded appearance. | A bench listing alone cannot create a match appearance or an invented rating. |
| Explore beyond football | Surface basketball reserves and the cricket team sheet from the match report. | A fan can open the player even when no independent match dossier exists. |

## Priority after Phase 1

1. Expand verified appearance logs and competition-specific history before adding comparisons. Separate minutes, starts and bench listings. Show sample size and competition next to any ranking.
2. Add local favourites, recently viewed players and position grouping on team pages. Keep search useful across sports.
3. Build comparison views for athletes in comparable roles and competitions. Add shot or touch maps only for fixtures with recorded locations. Defer ratings until methodology and coverage are defensible.

No backend, scheduled sync or FotMob data import is needed for the lineup flow.

