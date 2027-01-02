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

Added 1 January 2027: the parts an ordinary page is made of, in [shared/ui](../src/shared/ui/kit.tsx) with one [stylesheet](../src/shared/ui/kit.module.css). A page with a stage of its own (a match, a quiz, the shop, the leaderboard, the streak) keeps its own sheet. [History](../src/features/profile/history/history-screen.tsx) and the [login wall](../src/features/auth/components/auth-boundary.tsx) show how the parts go together.

| Part | What it is for |
| --- | --- |
| `Page`, `Lights` | The page's own blue and violet light, and a reading width of 46rem (`wide` is 72rem). `center` is for one message and its button, `full` for a page without the bars. `scene` puts the sport's arena behind the top, lit in two colours. |
| `Head`, `BackLink` | A bare chevron and the page's name in lights. It takes the place of the breadcrumb. `BackLink` goes back to where the visitor came from, or to the page above when they came from outside. `came` gives `Head` the same, for a page that is opened from many places. |
| `Podium` | The first three of anything on the drawn [podium](hub-backgrounds.md): the leaderboard, a league's best players, a race. |
| `TabLinks`, `Tabs`, `Chips` | Tabs that are pages, tabs within a page, and one of a few. Six short chips fit one line at 360px. |
| `Group`, `Row` | A heading and its plates. What it is stands on the left, how it ended on the right, or a key of its own (`end`). |
| `Title` | The name of a part of a page on its line, with what it comes to at the other end. |
| `Face` | A player's octagon portrait. Gold round it is you; the violet sign under it is the level. |
| `Key`, `SmallKey`, `Quiet` | The one main button (`tone="gold"` for spending or taking coins, `"red"` for what cannot be undone), the same small for the end of a row or a ticket (gold is for what is yours to take), and words to press for everything else. |
| `Empty`, `Medal` | One line that says what is missing, and the way to put something there. |
| `Modal`, `Ask` | The only frame for a pop-up. `dialog` asks a question, `sheet` holds a list, `full` a page's worth. `screen` has no frame, for something with a stage of its own; the browser's Back closes it, and a link on it needs `replace`. It comes up from the bottom on a phone and hands focus back when it closes. The sheet itself takes the focus, so no ring stands round its close button. |

Rules for every page:

1. One main thing and one `Key`.
2. Every tab has a name. An icon alone does not say what is behind it.
3. Say it once and in plain words: no `// CODE WORDS`, no "operative" or "dossier".
4. An empty page offers the next step.
5. Nothing hides behind the phone's bar. A fixed panel ends at `--platform-nav-height`.
6. No button leads nowhere.

[page-rules.test.mjs](../tests/operations/page-rules.test.mjs) holds the third and the last. Its lists are what is left from before; they only get shorter.

### Friends and duels

- [FriendsScreen](../src/features/friends/components/friends-screen.tsx): the requests, the duels that wait for you, then one table by XP with you in gold. `?with=` is a friend's own page. On a computer the [invite ticket](../src/features/friends/components/friend-sheets.tsx) stands beside the table.
- Becoming friends takes two (2 January 2027): you send a request and they say yes, or they ask and you accept. Every "Add friend", on the Friends page, the Leaderboard and a match's board, calls `askFriend` in [the friends store](../src/features/friends/state/friends-store.ts). Only an invite somebody came in on makes a friend without one. `npm run test:friends` fails if a button goes round it.
- Taking back a request or a friend on a player's profile takes a second press on the same button. A no is not told to the one who asked. What waits for you is counted on Friends in your profile.
- Without a server everybody says yes, 30 to 90 seconds after you ask, and one player at a time asks you, the next not before the day after your answer. Both stand-ins are in one part of the store and go when the server comes.
- A duel is played on something that is there anyway: a quiz of the day, a match's questions or a fantasy team. [The store](../src/features/duels/store.ts) keeps only who, on what, and how it ended; [play](../src/features/duels/play.ts) works out both sides and [the book](../src/features/duels/book.ts) says what each duel waits for. Under every quiz of today stands a [DuelRow](../src/features/duels/components/duel-row.tsx).
- Without a server a friend plays as their profile says they would, always the same way, and never by looking at how the match ended.
- Winning pays 10 XP, once a day against each friend, and no coins.

### Your profile

Rebuilt 2 January 2027. Three tabs that are pages: [Career](../src/features/profile/components/career-screen.tsx), [Wallet](../src/features/profile/components/wallet-screen.tsx) and [Account](../src/features/profile/components/account-screen.tsx). Each stands you, your coins or your pass on the same [stage](../src/features/profile/components/stage.tsx), on the left from 900px, and what to do beside it. The two sides are equal halves (the user's choice, not the Shop's 35 to 65), with the Shop's margins and gap. The stage is drawn 400px wide and grows with its half (`--big`), and what can be pressed on it undoes that and keeps its size.

- The stage takes its light from the frame you wear, and the banner you own hangs behind it ([glow](../src/features/profile/data/glow.ts)). Without a frame it is StatOz blue.
- Everything is counted from what was really played: [medals](../src/features/profile/data/medals.ts), the record, the best nights. Nothing is shown that cannot be won. A new medal is added in `medals.ts` and `countMedals`.
- "Your record" is the card of every other player's profile: three [dials](../src/features/profile/components/dials.tsx) round an octagon, predictions in cyan, picks in lime, quizzes in orange, and the best streak at its top. Use that one dial wherever somebody's record is shown. Each of your own opens its history.
- Twelve medals, each in bronze, silver, gold and platinum. The next metal fills up inside the medal, and on Career the two closest say under the shelf what is still to do. There is no match card on the profile: a match is predicted from Matches. A new one is celebrated once, after a new level, and never over an open pop-up.
- [Levels](../src/features/profile/data/levels.ts) give frames that the Shop does not sell. The road is on the XP page, and a reward not taken waits there.
- Every new player starts with example picks and match cards, so that results can be opened. `isExamplePick` and `isExampleCard` tell them from their own.
- A name on the page is the player's, chosen in [Your look](../src/features/profile/components/look-screen.tsx). Buying there and in the wallet goes through [useBuyLook](../src/features/profile/state/use-buy-look.tsx), which shows the Shop's own moment.
- Every kick-off goes by the place and the clock in Match times: use `useKickoff` or `useClockFormat`, never a format of your own.
- "Moving lights" off in Account does what the device's own setting for less motion does: `usePrefersReducedMotion` answers for both, and so does `html[data-still]` in CSS.

### How to play

[Fifteen guides](../src/features/how-to-play/data/guides.ts) in three groups, three steps each at most. Every step has a [picture](../src/features/how-to-play/components/guide-pictures.tsx) made of the real thing and no more than one line; picks have [one to try](../src/features/how-to-play/components/try-pick.tsx). The numbers come from the rules in the code, not from the text.

### XP

Nothing stores the total. [xp-gains](../src/features/profile/state/xp-gains.ts) reads every record that paid XP, and [xp-days](../src/features/profile/state/xp-days.ts) only remembers the day. A new way to earn XP is added in both `xpGains` and `usePlayerProgress`.

## Browsing

### The Shop scrolls as one page

On a phone the stage goes up with everything else: nothing but the bars stays put ([shop.module.css](../src/features/shop/components/shop.module.css)). What was tapped further down brings a slim plate to the foot of the screen, with the player wearing it and the one Buy button. Without a tap there is no plate. Side by side, on a desktop or a phone on its side, the player stays beside the goods.

### Buying is a show

Added 2 January 2027. Whatever is bought in the Shop gets all of the screen ([moment.tsx](../src/features/shop/components/moment.tsx)): the coins that were spent leave the purse, melt into one gold octagon, and it cracks open on the thing they paid for. A coin pack falls into a heap and flies into the purse.

- Everything is paid, kept and put on before the show starts. It can be skipped or closed at any moment and nothing is lost.
- What costs more takes longer to open: one knock to four. A second purchase in a row is quicker.
- A button that spends coins is gold all over, with nothing boxed on it: a real coin (`/assets/oz-coins/on-gold.webp`, made brighter with a dark edge so it shows on gold) and the price in the button's own dark ink, larger than the word. The flat coin icon is the button's yellow, so never use it there.
- At the end there is at most one gold button: the rest of the team's set, with its price. It is offered only if they can pay for it, and cannot be pressed until everything has settled. Without it the thing flies to the stage by itself.
- No lucky draws, no countdowns, no "only today" in here. What they get is what they chose.
- Somebody who asked for less motion buys without the show. The sound has a button, and it is remembered.
- The gold is the coin painter from signup ([coin-toss.ts](../src/features/onboarding/engine/coin-toss.ts)) with other shapes. Each picture depends only on the time ([buy-motion.ts](../src/features/shop/lib/buy-motion.ts)), so it can be tested and filmed.
- The pictures of the opening are drawn one after the other while it is still dark (`data-drawn`), and the sound is made when the browser is idle. Doing either at the opening makes it stutter.

### Matches and Quiz share the sport bar

[SportHubTabs](../src/features/matches/components/sport-hub-tabs.tsx) and [its CSS](../src/features/matches/components/sport-hub-tabs.module.css) define this navigation. The selected tab has white type, a cyan icon, a light wash and a glowing lower edge. Below 768px only the selected name remains visible. Arrow keys, Home and End change selection. The Shop's own [bar](../src/features/shop/components/shop-bar.tsx) has the same look and, on a phone, the same habit: the tab you are on has its name, the others are [icons](../src/features/shop/components/shop-icons.tsx) drawn like the sports (a thin line, cut corners, one solid part). Use this component for sport navigation. Generic filter chips serve a different purpose.

### How Matches and Quiz come in

Added 2 January 2027, beside the Leaderboard's rising podium and the Shop's shutter. Each tab arrives in its own way, in under a second, and everything can be pressed from the first moment.

- Matches deals its cards. On a ticket the two sides come in from their own edges, the seam flashes as they meet, and the score or the time lands between them. A race draws its circuit. Another day only passes in from its own side.
- Quiz lights its stage: the row's name flickers on, the light falls on each podium in turn, the game rises into it and the coin flips over.
- It plays when somebody goes to the tab or changes sport. Back shows the page as it was left. Less motion, on the device or under Account, plays nothing.
- [use-entrance.ts](../src/shared/hooks/use-entrance.ts) decides when: `useEntrance` for `data-enter` on the page, `useLateEntrance` for a line further down, which waits (`data-wait`) until it is first scrolled to. The CSS under those attributes says how: [feed](../src/features/matches/components/home-feed.module.css), [ticket](../src/features/matches/components/match-ticket.module.css), [stage](../src/features/games/hub/hub.module.css). `--i` is a card's place in its line and `--at` the moment it is dealt.
- Animate `transform` and `opacity` only, and move nothing past the page's own edge: a few pixels there flash a sideways scrollbar.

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

### Connections

Sixteen players, four clubs (rebuilt 2 January 2027). It plays on the shared quiz [stage](../src/features/games/shared/stage/stage.tsx).

- All four clubs hang over the [board](../src/features/games/connections/components/board.tsx) from the start. One is lit and the line under it asks for it by name; a tap on another club lights that one. Four of any club are right, whichever one is lit.
- A wrong four costs one of four lives and says how many were right ("3 of 4 played for Liverpool"). The same four twice costs nothing. The last four join by themselves.
- A player who is stuck can reveal the lit club, twice a puzzle. Its four line up by themselves. It costs no life and pays no XP, and it does not count as found on the hub or in a duel. An eye marks it where a found club has a tick.
- Four that belong together become one card: the crest on the club's shirt, a slash in its sleeve colour, and the string running from the crest through a pin for each player. First name small, surname large. A gold string is yours, a pale one was revealed, no string means nobody found them. Nothing is drawn behind the names.
- The button says what is missing ("Pick 3 more") until there are four, then Connect.
- A player is only dealt for a club people know them for. [known-for.ts](../src/features/games/connections/data/known-for.ts) holds that list, and `alsoAt` holds real clubs the career record misses, so a true four is never refused. A new player needs a line there before the quiz can use them.
- [Practice](../src/features/games/connections/components/walkthrough.tsx) is the same board with three clubs and famous players.

Hearts ([lives.tsx](../src/features/games/shared/stage/lives.tsx)), a player's clubs ([career.tsx](../src/features/games/shared/stage/career.tsx)) and the pointing hand ([coach.tsx](../src/features/games/shared/stage/coach.tsx)) are shared with Bingo and Who Are Ya.

### Quiz Duel

Added 1 January 2027. [Quiz Duel](../src/features/games/duel/components/quiz-duel.tsx) (`/challenge`) is you against a friend on the same five questions, on the Daily Quiz's own screen and [player](../src/features/games/daily-quiz/components/daily-play.tsx).

- There is no server. A six-character seed gives both players the same questions ([duel.ts](../src/features/games/duel/engine/duel.ts)). Somebody from the friends list answers from their profile. A friend on a link brings the answers they gave, which are in the link itself (`?c=`). The questions are found by their place in the bank, so a link made before the bank changes may open on other questions.
- More right answers wins; when that is level, the faster player does. A duel pays no XP or Oz, because it can be played without end.
- Each answer is saved as it is given. A duel that was left goes on at its next question.
- The score stands along the top while you play. In the result, a press on a coin of the trail shows the question and how the other player did on it.
- It opens from the Quiz tab, a Daily Quiz result, the Friends page and a rival's profile. Finished duels are in the history with the day's quizzes ([quiz-history.ts](../src/features/games/history/quiz-history.ts)), which reads the quizzes' own records and nothing else.

### Match quizzes

Rebuilt 2 January 2027. Every quiz on a match (Match Events, Match Basics, Race and the others) is one screen; Scoreline is a game of its own, below. The screen is [MatchQuiz](../src/features/predictions/components/match-quiz.tsx), played on Knowledge Arena's big screen, keys and trail like the Daily Quiz. It adds the match: its own ground, lit from each side in that team's colour ([pieces](../src/features/predictions/components/quiz-stage.tsx), [card](../src/features/predictions/components/quiz-card.tsx), [styles](../src/features/predictions/components/match-quiz.module.css)).

- The question is on top and the answers stand one below the other, at every width and on a phone on its side, where the screen scrolls if it must. Never the question on the left and the answers on the right, and never two answers to a row.
- The name is up for a moment, then question 1 comes by itself. What an answer is worth is on the screen's top edge, where the Daily Quiz has its clock.
- Nobody knows who is right before the match, so a tap fills every answer up to how many players chose it. It stays 1.9 seconds, shown on the trail, and can be changed in that time. A tap anywhere goes on sooner.
- The star at the end of the trail is the card. A free quiz enters itself; a paid one has the one gold button. Boosts place themselves and can be moved.
- After the match the questions play again: your answer alone, then green or red, then the score. Every coin opens its question afterwards.
- The room under the screen is kept for the quiz's longest question, so the big screen hangs still from one question to the next.

### Scoreline

Built 2 January 2027. Scoreline is only calling the score of a football match: free, one call a match, 3 points for the exact score and 2 for the right result, added up over the week. Everything is in [src/features/scoreline](../src/features/scoreline/index.ts). What a call is worth and where it stands comes from [calls.ts](../src/features/scoreline/calls.ts), never from a component.

- The score is set in two places only. On one match that is the [full screen](../src/features/scoreline/components/score-screen.tsx): tap an arrow, press Submit, then on to the next match without a call. For a whole day it is [all matches](../src/features/scoreline/components/scoreline-screen.tsx) (`/scoreline`), with one Submit for everything set there.
- The [card on a match](../src/features/scoreline/components/score-card.tsx) is small and is a way in, nothing more. Nothing can be set on it. It goes when calls have closed and you made none.
- The [strip on the Matches tab](../src/features/scoreline/components/score-strip.tsx) says the one thing to do: how many to reveal, or how many to call.
- The [tiles](../src/features/scoreline/components/score-tiles.tsx) say where a score stands: "?" nothing set, white set but not submitted, gold submitted, striped a result to reveal. An arrow sits over and under each.
- "9% called 1–2" comes from [votesForQuestion](../src/mocks/matches/quizzes/index.ts). It never looks at the result, so it cannot give one away.
- On the all matches page the ones to call come first, then yours that are being played, then results. The stub shows the kick-off time, and a clock in the last hour.
- The screen borrows the quiz arena's styles. Import the arena before the Daily Quiz clock: both style the same paragraph and the later file wins.

## The way in

Built 1 January 2027: login, signup and the first coins. The drawings are on a private canvas, "StatOz login and signup".

- One form for new and old players, no password: [login-form.tsx](../src/features/auth/components/login-form.tsx). It stands on `/login` beside the poster, and nowhere else.
- Whatever needs an account calls `requireAuth({ intent })`; add `streak: true` when the streak is what is at stake, and `returnTo` only to go somewhere else. That opens the pop-up "Sign your card to ..." ([login-sheet.tsx](../src/features/auth/components/login-sheet.tsx), 2 January 2027). It asks for nothing and has no email field: it leads to `/login`, and from there back to the same page. What is held only on the screen, such as a stake that was typed, is not kept.
- In the pop-up a guest signs their own player card, or just presses the button. The lights go on and the card flies to the login page, where it stands in front of the five stars. Signing is never needed. The pop-up sits in the root layout, so it lives through the change of page: [card-show.ts](../src/features/auth/signing/card-show.ts) runs it on one clock, and [signed-card.ts](../src/features/auth/state/signed-card.ts) hands the card over. The signature is kept nowhere and is gone when they leave the login page. The pop-up must not be able to scroll (`overflow: clip`): the browser scrolls to a focused button while the sheet is still below the screen, and the card is then measured in the wrong place.
- While the card stands there the poster is a still picture without its tagline: the film shows large cards in the same spot.
- [login-service.ts](../src/features/auth/login-service.ts) is the one place a real login server plugs in. Until there is one, Google and the emailed code show only in development, where any six digits except 000000 pass. The built site asks for an email and lets it in.
- Logging in is the job of that screen, so the coins are one quiet line there. They get their own moment later.
- Signing up is two steps, [onboarding-screen.tsx](../src/features/onboarding/components/onboarding-screen.tsx): a name and a face, then clubs. The name is filled in from the email. Clubs can be skipped. The second step is in the address, so a phone's Back leads to the first.
- Clubs wear crests we made up from two colours and a code ([club-crest.tsx](../src/features/onboarding/components/club-crest.tsx)), the same ones as in Matches. Real badges belong to the clubs: never show one where a player picks or wears a club. A crest stands by itself, with no box or plate round it; a picked one has a gold edge in its own shape.
- A guest has no coins. Nothing shows them a balance, and whatever costs coins (a hint, an extra guess, the Shop) asks them to log in.
- The first 1,000 coins are the big moment. They start by themselves the moment signing up is done ([first-coins.tsx](../src/features/onboarding/components/first-coins.tsx)): no coin to flip and no button before them, so the code, the stadium and the sound are all made ready on the clubs step. [coin-motion.ts](../src/features/onboarding/engine/coin-motion.ts) says where everything is at any second, [coin-toss.ts](../src/features/onboarding/engine/coin-toss.ts) draws it, [coin-show.ts](../src/features/onboarding/engine/coin-show.ts) runs the clock, the sound and the buzz. A tap skips to the end. Less motion, or no WebGL, gets a still picture of the end. Make the canvas inside the effect: React runs effects twice in development, and a canvas whose context was given back cannot draw again.
- The last button goes on with what they were doing ([next-up.ts](../src/features/onboarding/next-up.ts)): the quiz they came from, the next one if that is done, or today's Daily Quiz.
- Somebody who comes back gets "Welcome back" on a plate for three seconds, on the page they land on.
- Logging out leaves the browser as a first visit finds it. `signOut` in [auth-session.ts](../src/features/auth/state/auth-session.ts) puts every record of the player away under their own name, and they find all of it when they return. A store that keeps something about a player has its key on the list there, or a guest sees it: `tests/logout.test.ts` fails for a key that is not on it.
- A guest has nothing. The example picks and predictions are for a new player only, so a store that starts somebody off with something asks `readAuthSession` first. A store that keeps in memory what it has read listens for a change of player all the time, not only while a page shows it.

## The daily streak

Rebuilt 31 December 2026 on the quiz stage's own tokens, buttons and plate ([stage.module.css](../src/features/games/shared/stage/stage.module.css)). One lit thing says everything: a [torch](../src/features/streaks/components/torch.tsx).

- The fire is the state. It burns full once today is played, low while today is still to play, and is out when there is no streak. The board's edge, the light on the gate and the flame in the top bar follow it, so no label repeats it.
- Behind it stands the [StatOz gate](hub-backgrounds.md): our mark as an arch, with the sports carved in. It is drawn twice, in the cold and in firelight, and the real fire fades between them. It must stay darker than the fire and the board.
- Days are coins on a chain. Days played one after the other are joined; the week opens into the month on the same board.
- There is one main button: gold to claim a reward, otherwise cyan and straight into the next quiz of the player's sport, with the time left today. The button says only what it does; the time left, or why to press it, stands under it in small quiet type.
- A guest has a streak too, and the screen shows it with "Log in" as the one button. It moves into the account when they log in on that browser (`switchPlayerData` in [auth-session.ts](../src/features/auth/state/auth-session.ts)); so do the quizzes a guest has finished; coins and the rest start fresh. A player who already has an account here gets those days and quizzes added to their own, and a day that is in both stays as it was ([guest-plays.ts](../src/features/auth/state/guest-plays.ts)). A guest cannot claim: a ready reward leads to the login and waits there.
- Rewards stand along a road that burns up to where the streak is. A press on one says what it is, and a press on one that is ready takes it.
- The [celebration](../src/features/streaks/components/streak-celebration.tsx) is the same torch over the finished game. It hands over a reward there and then. It is fetched only when there is one, because its host is on every page; keep the screen and the rewards out of `features/streaks/index.ts` for the same reason.
- The [fire](../src/features/streaks/fire.ts) is worked out, not animated: hot gas on a grid of 64 by 72 cells, with gusts, crackles and hot spots at random moments. There is no clip and no cycle, so never put a repeating CSS animation back on it. The [painter](../src/features/streaks/fire-painter.ts) gives each heat one flat colour with a clean edge, which keeps it in the same family as the coins and boards.
- The [torch](../src/features/streaks/components/torch-body.tsx) is drawn as slices of one round body, in three sheets: the far side with the coals, the near side, and the light on it. The fire stands between the first two, and its own brightness sets the third, so the vents and the lip flicker with it.
- The fire leans away from a finger or a pointer, and a press pauses it. Under reduced motion it grows once and stands still; without WebGL 2 there is a flat flame instead. To change how it burns, tune `beds` in `fire.ts`; `tests/streaks.test.ts` checks that it never repeats.

## The leaderboard

Rebuilt 1 January 2027 on the sport's own ground, like Quiz. [Screen](../src/features/leaderboard/components/leaderboard-screen.tsx), [board styles](../src/features/leaderboard/components/board.module.css), [podium styles](../src/shared/ui/podium.module.css).

- One board at a time, with its name in lights. The [arrows and a swipe](../src/features/leaderboard/components/board-picker.tsx) go to the next board of the sport and round again; the name opens all of them. It is the same hand as the day in Matches. Changing sport keeps the quiz you were on, if that sport has it ([boards.ts](../src/features/leaderboard/boards.ts)).
- Scoreline is a board of its own, over every match. It is the only one with Friends; with no friends yet it leads to the Friends page.
- The first three stand on a drawn [podium](hub-backgrounds.md). It says place, name and score, so there is no table head. Everyone else has one row: place, face, name, places won or lost, score.
- Gold is the player: their row, and the [plate](../src/features/leaderboard/components/your-standing.tsx) at the foot of the screen that says what it takes to pass the next player. The plate goes when your own row is in view and during a search, and gives up its space.
- Cyan is what can be pressed. The key on the plate leads to where that board's points are earned.
- Search opens in the sport bar, on the same page, and keeps everyone's place. `/leaderboard/search` still works and opens the page with the search ready.
- The dates and how a board counts are behind "How ranking works", under the list. That pop-up and the chooser are one [sheet](../src/features/leaderboard/components/sheet.tsx). It closes when what it hangs from moves on screen; do not go by the scroll position, which also changes when the page above grows or shrinks.
- Anybody else's row opens [their profile](../src/features/profile/components/rival-dossier.tsx) over the whole screen (`Modal` with `screen`): your own profile's stage in what they wear ([looks](../src/mocks/leaderboard/looks.ts)), then their place, level, finest medals, career and the two of you side by side. Its colour is their team's; gold is only your side. A match's board opens the same one.
- Rivals each have a face of their own (`rivalFaces` in [avatars.ts](../src/mocks/onboarding/avatars.ts)), the same one on every page.

## Choosing a reference for the next screen

Trace the route through [GameLauncher](../src/features/games/components/game-launcher.tsx) before copying a quiz pattern. [Daily Quiz](../src/features/games/daily-quiz/components/daily-quiz.tsx) plays on Knowledge Arena's [stage](../src/features/games/quiz/components/stage.tsx), with the same big screen, answer keys and question trail in a room of its own. It adds a [shot clock](../src/features/games/daily-quiz/components/shot-clock.tsx) on top of the screen: gold while a right answer still earns the speed bonus, red for the last five seconds. The older framed round in `arena.module.css` and `quiz-round.module.css` is left only for Who Are Ya's notices, so don't start a new quiz from it. For Matches home, start with the current tickets and covers. Older editorial components still appear in other contexts.

Two details are worth checking on future changes. The two full-screen games implement very similar cyan buttons and progress coins in separate CSS modules, so compare their press, focus and disabled states together. At phone widths, check long team names and prompts against the two-column layout, and test search with the on-screen keyboard open.
