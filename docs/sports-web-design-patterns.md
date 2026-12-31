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

## Browsing

### Matches and Quiz share the sport bar

[SportHubTabs](../src/features/matches/components/sport-hub-tabs.tsx) and [its CSS](../src/features/matches/components/sport-hub-tabs.module.css) define this navigation. The selected tab has white type, a cyan icon, a light wash and a glowing lower edge. Below 768px only the selected name remains visible. Arrow keys, Home and End change selection. Use this component for sport navigation. Generic filter chips serve a different purpose.

### Matches

- [TrendingFeed](../src/features/matches/components/trending-feed.tsx) groups content by what a visitor wants to do. Picks, results, fixtures and quizzes have distinct sections. Empty sections disappear. [Rail](../src/features/matches/components/rail.tsx) supports manual browsing and restores position. [SportMatchFeed](../src/features/matches/components/sport-match-feed.tsx) puts the day directly under the sport bar and groups tickets by league.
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

A coin that says a game is under way opens that game, not its start screen. Guess the Player and Bingo go straight in, and their back arrow then returns to the hub. A half-played Daily Quiz first asks if the player is ready, because its clock would otherwise start by itself.

## Playing

Both games keep a stable scene, back control, central subject, interaction area and progress trail. The trail doubles as a way to review earlier choices. Preserve room for controls first, then size the illustration to the available height.

| | Who Are Ya? | Knowledge Arena |
| --- | --- | --- |
| Scene | A player card in a lit locker. The room dims during play. | A suspended scoreboard in a stadium. The selected path colours the lights. |
| Decision | Search for a player. Five clue tiles compare the guess. Green means match, gold means close and slate means miss. | Choose a path and set, then press Play. A replay shows the price first. During play one tap commits an answer. Green and red verdicts also have check and cross icons. |
| Progress | Eight coins retain earlier guesses. The portrait sharpens with each guess and colour returns halfway through. Practice uses the same board. | The set trail becomes a ten-question trail. The board stays in place for feedback, results and review. Earned stars, XP and Oz explain the outcome. |
| Small screens | The visible viewport above the keyboard determines where search and clues fit. | Answers stack on phones, form two columns on larger screens and sit beside the board in short landscape views. |
| Source | [Round](../src/features/games/who-are-ya/components/round.tsx), [stage](../src/features/games/who-are-ya/components/stage.tsx), [styles](../src/features/games/who-are-ya/components/who-are-ya.module.css) | [SportQuiz](../src/features/games/quiz/components/sport-quiz.tsx), [stage](../src/features/games/quiz/components/stage.tsx), [styles](../src/features/games/quiz/components/knowledge-arena.module.css) |

## Choosing a reference for the next screen

Trace the route through [GameLauncher](../src/features/games/components/game-launcher.tsx) before copying a quiz pattern. [Daily Quiz](../src/features/games/daily-quiz/components/daily-quiz.tsx) uses the timed round layout in `arena.module.css` and `quiz-round.module.css`. Knowledge Arena uses the separate stage above. For Matches home, start with the current tickets and covers. Older editorial components still appear in other contexts.

Two details are worth checking on future changes. The two full-screen games implement very similar cyan buttons and progress coins in separate CSS modules, so compare their press, focus and disabled states together. At phone widths, check long team names and prompts against the two-column layout, and test search with the on-screen keyboard open.
