# Sports Web design patterns

Reviewed 30 December 2026 against local commit `7b8fd00` and the newer working files for Matches and the shared sport bar. The links below point to the active implementations. The working changes may differ from the published site.

Visual checks used local Chromium at 1366 × 900 and 390 × 844 with reduced motion. They covered Trending, football fixtures, a live football detail page, the Quiz hub, Who Are Ya introduction and practice, and Knowledge Arena selection and play. Other states, timing and landscape behaviour were reviewed in source.

## What carries across screens

Give each view one thing to read first. On a fixture it is the score or start time. In the Quiz hub it is the row's name in lights. In play it is the mystery player or the question. The surrounding artwork points toward that subject. The same information moves to a quieter position once it has served its purpose.

| Decision | How it works in the current code |
| --- | --- |
| Type | Orbitron distinguishes headings, scores, game titles and primary actions. Space Grotesk carries team names, questions, answers and supporting text. The large slanted capitals belong mainly to game branding. Long questions use balanced lines and a smaller size. |
| Light and colour | Deep navy keeps white text legible. Cyan marks focus, selection and the main action. Gold draws attention to the player's stake, progress or reward. Team colours enter from opposite edges of a match. A game's own accent lights its art. Feedback colours have local meanings. |
| Shape | A ticket has a tear line and notches. A cover has a thin clipped frame. A quiz on its hub has no frame: it stands on a podium in its own light. A button has a bright lip and a darker raised base that compresses on press. Match the outline to the cut corners using layered shapes. |
| Copy | Let the enclosing section supply context. A ticket under a league heading omits that league. A cover identifies the game without giving away a question. Keep the complete accessible name when shortening the visible label. |
| Motion | Use movement to show what changed. Focus sets a podium's art moving, a key depresses, a trail advances, a portrait clears. Preserve the same information when motion is reduced. |

[Global CSS](../src/app/globals.css) imports the shared Games tokens and typography from `@statoz/design-system`. It sets a 10px minimum for the two smallest text tokens. Feature CSS supplies the surface shapes, scene layout and state colours.

## The bars on every page

Rebuilt 1 January 2027, twice that day: the [top bar](../src/features/shell/components/platform-top-bar.tsx) and, on phones, the [bottom bar](../src/features/shell/components/platform-primary-nav.tsx), in one [stylesheet](../src/features/shell/components/platform-top-bar.module.css).

- The bars have no colour of their own. They stand in the page's light, blue from the left and violet from the right, and one thin line closes them. The sport bar is the top bar's second row, on the same ground, so the line under it is the only one. The numbers of those lights are in three stylesheets (the kit, platform-top-bar, sport-hub-tabs): change them together.
- The StatOz board hangs in the middle, with two destinations on either side. Coins are at the left end; the streak and the face are at the right. Below 1240px the board keeps the mark alone.
- Every level says "you are here" in its own way, and no two alike stand on top of each other: a destination stands under a lamp at the top edge; a sport has a lit line below it; a day is a plate.
- The four destinations are upright capitals in Space Grotesk, lettered like SPORTS on the board. Orbitron has no italic, so a slant is the browser bending its letters: keep that to game titles, never in the bars.
- Destinations are words at the top. Only the phone's bar has [icons](../src/features/shell/components/nav-icons.tsx), because the sport bar right below the top one has its own.
- On a phone the tab you are on stands up from the bar on the same plate as the board, turned over. It stays inside the height the page keeps free (`--platform-nav-height`). The bar beside it is lower by `--platform-nav-rise`, so a panel docked on the bar takes that much off its `bottom` and adds it to its padding.
- `--ds-dashboard-header-height` is 4rem, and 3.5rem on phones (set in platform-frame). Read the variable.
- The flame is lit once today is played. From 100,000 coins the count is rounded. The coin's middle stays 18px from the link's left edge, where flying coins land. The face wears its frame and its level. A guest gets one key, Log in, and no purse: the first coins come with signing up.
- Breadcrumbs are for deeper pages. Quiz, Shop and Leaderboard have none, since the top bar already says where you are.

## The kit

Added 1 January 2027: the parts an ordinary page is made of, in [shared/ui](../src/shared/ui/kit.tsx) with one [stylesheet](../src/shared/ui/kit.module.css). A page with a stage of its own (a match, a quiz, the shop, the leaderboard, the streak) keeps its own sheet. [History](../src/features/profile/components/profile-history.tsx) and the [login wall](../src/features/auth/components/auth-boundary.tsx) show how the parts go together.

| Part | What it is for |
| --- | --- |
| `Page`, `Lights` | The page's own blue and violet light, and a reading width of 46rem (`wide` is 72rem). `center` is for one message and its button, `full` for a page without the bars. `scene` puts the sport's arena behind the top, lit in two colours. |
| `Head`, `BackLink` | A bare chevron and the page's name in lights. It takes the place of the breadcrumb. `BackLink` goes back to where the visitor came from, or to the page above when they came from outside. |
| `Podium` | The first three of anything on the drawn [podium](hub-backgrounds.md): the leaderboard, a league's best players, a race. |
| `TabLinks`, `Tabs`, `Chips` | Tabs that are pages, tabs within a page, and one of a few. Six short chips fit one line at 360px. |
| `Group`, `Row` | A heading and its plates. What it is stands on the left, how it ended on the right. |
| `Key`, `Quiet` | The one main button, and words to press for everything else. |
| `Empty`, `Medal` | One line that says what is missing, and the way to put something there. |
| `Modal`, `Ask` | The only frame for a pop-up. `dialog` asks a question, `sheet` holds a list, `full` a page's worth. It comes up from the bottom on a phone and hands focus back when it closes. |

Rules for every page:

1. One main thing and one `Key`.
2. Every tab has a name. An icon alone does not say what is behind it.
3. Say it once and in plain words: no `// CODE WORDS`, no "operative" or "dossier".
4. An empty page offers the next step.
5. Nothing hides behind the phone's bar. A fixed panel ends at `--platform-nav-height`.
6. No button leads nowhere.

[page-rules.test.mjs](../tests/operations/page-rules.test.mjs) holds the third and the last. Its lists are what is left from before; they only get shorter.

## Browsing

### The Shop scrolls as one page

On a phone the stage goes up with everything else: nothing but the bars stays put ([shop.module.css](../src/features/shop/components/shop.module.css)). What was tapped further down brings a slim plate to the foot of the screen, with the player wearing it and the one Buy button. Without a tap there is no plate. Side by side, on a desktop or a phone on its side, the player stays beside the goods.

### Matches and Quiz share the sport bar

[SportHubTabs](../src/features/matches/components/sport-hub-tabs.tsx) and [its CSS](../src/features/matches/components/sport-hub-tabs.module.css) define this navigation. The selected tab has white type, a cyan icon, a light wash and a glowing lower edge. Below 768px only the selected name remains visible. Arrow keys, Home and End change selection. The Shop's own [bar](../src/features/shop/components/shop-bar.tsx) has the same look and, on a phone, the same habit: the tab you are on has its name, the others are [icons](../src/features/shop/components/shop-icons.tsx) drawn like the sports (a thin line, cut corners, one solid part). Use this component for sport navigation. Generic filter chips serve a different purpose.

### Matches

- [TrendingFeed](../src/features/matches/components/trending-feed.tsx) groups content by what a visitor wants to do. Picks, results, fixtures and quizzes have distinct sections. Empty sections disappear. [Rail](../src/features/matches/components/rail.tsx) supports manual browsing and restores position. [SportMatchFeed](../src/features/matches/components/sport-match-feed.tsx) puts the day directly under the sport bar and groups tickets by league.
- [MatchDays](../src/features/matches/components/match-days.tsx) keeps the day you are on in the middle, with its week on either side. A day without a match is dim and cannot be chosen. The arrows, and a swipe, go to the next day with a match, however far off. The day in the middle opens the [calendar](../src/features/matches/components/day-calendar.tsx), where each day with a match is a coin and its arrows skip months without one. It hangs under the day on desktop and comes up from the bottom on a phone.
- [Feed layout](../src/features/matches/components/home-feed.module.css) uses three fixtures, four quiz covers or five picks across at full width. Short rows stay centred. Below 560px fixtures fit two across. Other dense rows can swipe horizontally.
- [MatchTicket](../src/features/matches/components/match-ticket.tsx) puts competition and status above opposing identities and a central score. One timely prompt or reward sits on the stub. [The frame](../src/features/matches/components/match-ticket.module.css) responds to its container. The latest local version removes the live graph behind the score and adds an upright variant for results beside picks. A result awaiting reveal conceals the score.
- [MatchPage](../src/features/matches/match-page/match-page.tsx) gives the graph and sport-specific detail room. A slim header keeps the score visible as the hero scrolls away. Match, Play and Stats separate the story, actions and numbers. Football, cricket, basketball and motorsport use this composition. Tennis follows a separate route branch.

In the live football example, the same two team colours connect the score, momentum graph, goal markers and key moments. A gold outline separates the player's prediction strip from the teams' performance. At 390px the seven prediction markers move onto a second line below rank and XP. This preserves the full history while keeping the score dominant.

### Quiz

Matches has tickets; Quiz has a stage (rebuilt 31 December 2026). The two share a palette and the sport bar, and nothing of each other's form. In [QuizHub](../src/features/games/hub/quiz-hub.tsx) the sport's arena stands behind the top of the page and every quiz is a [podium](../src/features/games/hub/podium.tsx): art without a frame, a light in the game's accent, one coin on the front. All of it is the link, so there is no worded button.

- The coin is the whole status. New is a play mark in the game's colour, or a lock for a guest who must log in. Half played is a gold ring as far round as the player is, with the count. Finished is a green tick with the score, and the art dims. Knowledge Arena shows the stars earned.
- [The rows](../src/features/games/hub/rows.ts) decide what stands where. Trending has a row for each kind of quiz, one podium a sport. Half-played games leave their row for Keep Playing, and an empty row goes. A sport's page is one untitled group.
- Knowledge Arena is one quiz. Its paths and sets are chosen inside it, never on the hub.
- A title sits 28px above its podiums and 72px below the row before it (20px and 52px on a phone).

A coin that says a game is under way opens that game, not its start screen. Guess the Player and Bingo go straight in, and their back arrow then returns to the hub. A half-played Daily Quiz first shows which question is next and waits for Keep playing, because its clock would otherwise start by itself.

### A league, a team, and a player in a match

Rebuilt 1 January 2027. All three stand in the sport's arena, with a bare chevron and the name in lights.

- [League](../src/features/leagues/components/league-screen.tsx): Table, Matches (Races in Formula 1) and Stats. A tab with nothing to show is not there. The first three rows are taller and carry their club's light; your own club's row is gold. Zones are a thin coloured edge with one legend under the table. A finished season has its champion on a gold plate.
- [Team](../src/features/leagues/components/team-screen.tsx): Season, Matches and Squad. The season is its [place after every match](../src/features/leagues/components/charts.tsx), then a few figures with where they stand in the league. The Follow star asks a guest to log in.
- [Player in a match](../src/features/matches/components/match-player-card.tsx): three figures, then the match itself (every ball in cricket, a touch map in football), then the rest. What the player has none of is left out. A name on a match page opens it in place, and the arrows go to the next player of that side. The page at `/matches/<match>/players/<player>` is the same card.
- Charts light one line in the side's colour and keep the rest in steel. Crests name the lines. A finger, the mouse or the arrow keys move along them.
- The tab is in the address (`?tab=`), and the page is sent with its first tab open.
- On a phone a table shows the short name, which takes a second line before it is cut. Below 385px the form goes, not the name.

Where it comes from: [sync-league-seasons.mjs](../scripts/sync-league-seasons.mjs) writes `src/mocks/leagues/seasons.json` from ESPN's public feeds (`node scripts/sync-league-seasons.mjs epl`). Nothing runs it by itself, so the tables are as old as the last run. [season.ts](../src/domain/leagues/season.ts) works out the rest from the results. A match that the app still has open, or whose result is still to reveal, counts in no table and no total. Import [pages.ts](../src/mocks/leagues/pages.ts) from a page's server side only: it holds every league.

Check: `npm run test:leagues`.

## Playing

Both games keep a stable scene, back control, central subject, interaction area and progress trail. The trail doubles as a way to review earlier choices. Preserve room for controls first, then size the illustration to the available height.

| | Who Are Ya? | Knowledge Arena |
| --- | --- | --- |
| Scene | A player card in a lit locker. The room dims during play. | A suspended scoreboard in a stadium. The selected path colours the lights. |
| Decision | Search for a player. Five clue tiles compare the guess. Green means match, gold means close and slate means miss. | Choose a path and set, then press Play. A replay shows the price first. During play one tap commits an answer. Green and red verdicts also have check and cross icons. |
| Progress | Eight coins retain earlier guesses. The portrait sharpens with each guess and colour returns halfway through. Practice uses the same board. | The set trail becomes a ten-question trail. The board stays in place for feedback, results and review. Earned stars, XP and Oz explain the outcome. |
| Small screens | The visible viewport above the keyboard determines where search and clues fit. | Answers stack on phones, form two columns on larger screens and sit beside the board in short landscape views. |
| Source | [Round](../src/features/games/who-are-ya/components/round.tsx), [stage](../src/features/games/who-are-ya/components/stage.tsx), [styles](../src/features/games/who-are-ya/components/who-are-ya.module.css) | [SportQuiz](../src/features/games/quiz/components/sport-quiz.tsx), [stage](../src/features/games/quiz/components/stage.tsx), [styles](../src/features/games/quiz/components/knowledge-arena.module.css) |

### Quiz Duel

Added 1 January 2027. [Quiz Duel](../src/features/games/duel/components/quiz-duel.tsx) (`/challenge`) is you against a friend on the same five questions, on the Daily Quiz's own screen and [player](../src/features/games/daily-quiz/components/daily-play.tsx).

- There is no server. A six-character seed gives both players the same questions ([duel.ts](../src/features/games/duel/engine/duel.ts)). Somebody from the friends list answers from their profile. A friend on a link brings the answers they gave, which are in the link itself (`?c=`). The questions are found by their place in the bank, so a link made before the bank changes may open on other questions.
- More right answers wins; when that is level, the faster player does. A duel pays no XP or Oz, because it can be played without end.
- Each answer is saved as it is given. A duel that was left goes on at its next question.
- The score stands along the top while you play. In the result, a press on a coin of the trail shows the question and how the other player did on it.
- It opens from the Quiz tab, a Daily Quiz result, the Friends page and a rival's profile. Finished duels are in the history with the day's quizzes ([quiz-history.ts](../src/features/games/history/quiz-history.ts)), which reads the quizzes' own records and nothing else.

## The way in

Built 1 January 2027: login, signup and the first coins. The drawings are on a private canvas, "StatOz login and signup".

- One form for new and old players, no password: [login-form.tsx](../src/features/auth/components/login-form.tsx). It stands on `/login` beside the poster, and in a sheet over a game, so nobody leaves the page they were on. Call `requireAuth({ intent })`; add `streak: true` when the streak is what is at stake, and `returnTo` only to go somewhere else.
- [login-service.ts](../src/features/auth/login-service.ts) is the one place a real login server plugs in. Until there is one, Google and the emailed code show only in development, where any six digits except 000000 pass. The built site asks for an email and lets it in.
- Logging in is the job of that screen, so the coins are one quiet line there. They get their own moment later.
- Signing up is two steps, [onboarding-screen.tsx](../src/features/onboarding/components/onboarding-screen.tsx): a name and a face, then clubs. The name is filled in from the email. Clubs can be skipped. The second step is in the address, so a phone's Back leads to the first.
- Clubs wear crests we made up from two colours and a code ([club-crest.tsx](../src/features/onboarding/components/club-crest.tsx)), the same ones as in Matches. Real badges belong to the clubs: never show one where a player picks or wears a club. A crest stands by itself, with no box or plate round it; a picked one has a gold edge in its own shape.
- A guest has no coins. Nothing shows them a balance, and whatever costs coins (a hint, an extra guess, the Shop) asks them to log in.
- The first 1,000 coins are the big moment. They start by themselves the moment signing up is done ([first-coins.tsx](../src/features/onboarding/components/first-coins.tsx)): no coin to flip and no button before them, so the code, the stadium and the sound are all made ready on the clubs step. [coin-motion.ts](../src/features/onboarding/engine/coin-motion.ts) says where everything is at any second, [coin-toss.ts](../src/features/onboarding/engine/coin-toss.ts) draws it, [coin-show.ts](../src/features/onboarding/engine/coin-show.ts) runs the clock, the sound and the buzz. A tap skips to the end. Less motion, or no WebGL, gets a still picture of the end. Make the canvas inside the effect: React runs effects twice in development, and a canvas whose context was given back cannot draw again.
- The last button goes on with what they were doing ([next-up.ts](../src/features/onboarding/next-up.ts)): the quiz they came from, the next one if that is done, or today's Daily Quiz.
- Somebody who comes back gets "Welcome back" on a plate for three seconds, on the page they land on.

## The daily streak

Rebuilt 31 December 2026 on the quiz stage's own tokens, buttons and plate ([stage.module.css](../src/features/games/shared/stage/stage.module.css)). One lit thing says everything: a [torch](../src/features/streaks/components/torch.tsx).

- The fire is the state. It burns full once today is played, low while today is still to play, and is out when there is no streak. The board's edge, the light on the gate and the flame in the top bar follow it, so no label repeats it.
- Behind it stands the [StatOz gate](hub-backgrounds.md): our mark as an arch, with the sports carved in. It is drawn twice, in the cold and in firelight, and the real fire fades between them. It must stay darker than the fire and the board.
- Days are coins on a chain. Days played one after the other are joined; the week opens into the month on the same board.
- There is one main button: gold to claim a reward, otherwise cyan and straight into the next quiz of the player's sport, with the time left today. The button says only what it does; the time left, or why to press it, stands under it in small quiet type.
- A guest has a streak too, and the screen shows it with "Log in" as the one button. It moves into the account at the first login on that browser (`switchPlayerData` in [auth-session.ts](../src/features/auth/state/auth-session.ts)); so do the quizzes a guest has finished; coins and the rest start fresh. A guest cannot claim: a ready reward leads to the login and waits there.
- Rewards stand along a road that burns up to where the streak is. A press on one says what it is, and a press on one that is ready takes it.
- The [celebration](../src/features/streaks/components/streak-celebration.tsx) is the same torch over the finished game. It hands over a reward there and then. It is fetched only when there is one, because its host is on every page; keep the screen and the rewards out of `features/streaks/index.ts` for the same reason.
- The [fire](../src/features/streaks/fire.ts) is worked out, not animated: hot gas on a grid of 64 by 72 cells, with gusts, crackles and hot spots at random moments. There is no clip and no cycle, so never put a repeating CSS animation back on it. The [painter](../src/features/streaks/fire-painter.ts) gives each heat one flat colour with a clean edge, which keeps it in the same family as the coins and boards.
- The [torch](../src/features/streaks/components/torch-body.tsx) is drawn as slices of one round body, in three sheets: the far side with the coals, the near side, and the light on it. The fire stands between the first two, and its own brightness sets the third, so the vents and the lip flicker with it.
- The fire leans away from a finger or a pointer, and a press pauses it. Under reduced motion it grows once and stands still; without WebGL 2 there is a flat flame instead. To change how it burns, tune `beds` in `fire.ts`; `tests/streaks.test.ts` checks that it never repeats.

## The leaderboard

Rebuilt 1 January 2027 on the sport's own ground, like Quiz. [Screen](../src/features/leaderboard/components/leaderboard-screen.tsx), [board styles](../src/features/leaderboard/components/board.module.css), [podium styles](../src/shared/ui/podium.module.css).

- One board at a time, with its name in lights. The [arrows and a swipe](../src/features/leaderboard/components/board-picker.tsx) go to the next board of the sport and round again; the name opens all of them. It is the same hand as the day in Matches. Changing sport keeps the quiz you were on, if that sport has it ([boards.ts](../src/features/leaderboard/boards.ts)).
- The first three stand on a drawn [podium](hub-backgrounds.md). It says place, name and score, so there is no table head. Everyone else has one row: place, face, name, places won or lost, score.
- Gold is the player: their row, and the [plate](../src/features/leaderboard/components/your-standing.tsx) at the foot of the screen that says what it takes to pass the next player. The plate goes when your own row is in view and during a search, and gives up its space.
- Cyan is what can be pressed. The key on the plate leads to where that board's points are earned.
- Search opens in the sport bar, on the same page, and keeps everyone's place. `/leaderboard/search` still works and opens the page with the search ready.
- The dates and how a board counts are behind "How ranking works", under the list. That pop-up and the chooser are one [sheet](../src/features/leaderboard/components/sheet.tsx). It closes when what it hangs from moves on screen; do not go by the scroll position, which also changes when the page above grows or shrinks.
- Rivals each have a face of their own (`rivalFaces` in [avatars.ts](../src/mocks/onboarding/avatars.ts)), the same one on every page.

## Choosing a reference for the next screen

Trace the route through [GameLauncher](../src/features/games/components/game-launcher.tsx) before copying a quiz pattern. [Daily Quiz](../src/features/games/daily-quiz/components/daily-quiz.tsx) plays on Knowledge Arena's [stage](../src/features/games/quiz/components/stage.tsx), with the same big screen, answer keys and question trail in a room of its own. It adds a [shot clock](../src/features/games/daily-quiz/components/shot-clock.tsx) on top of the screen: gold while a right answer still earns the speed bonus, red for the last five seconds. The older framed round in `arena.module.css` and `quiz-round.module.css` remains for Connections and for Who Are Ya's notices, so don't start a new quiz from it. For Matches home, start with the current tickets and covers. Older editorial components still appear in other contexts.

Two details are worth checking on future changes. The two full-screen games implement very similar cyan buttons and progress coins in separate CSS modules, so compare their press, focus and disabled states together. At phone widths, check long team names and prompts against the two-column layout, and test search with the on-screen keyboard open.
