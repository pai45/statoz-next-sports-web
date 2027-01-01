import type { ModeGuide } from "../types";

/**
 * Guides for the QUIZ tab's games, which the hub promises "Rules for every
 * game here". Kept short on purpose: three facts at a glance, three moves, a
 * rule or two. The games themselves teach the rest by being played.
 */
export const quizGuides: ModeGuide[] = [
  {
    id: "quiz-duel",
    title: "QUIZ DUEL",
    tagline: "You and a friend, the same five questions",
    subtitle: "// ONE AGAINST ONE",
    purpose: "Challenge a friend to the same five questions. Most right answers wins.",
    icon: "groups",
    accent: "violet",
    stats: [
      { icon: "quiz", label: "5 QUESTIONS", sub: "the same for both", accent: "cyan" },
      { icon: "timer", label: "15 SECONDS", sub: "per question", accent: "warning" },
      { icon: "groups", label: "ANY FRIEND", sub: "on your list or by link", accent: "violet" },
    ],
    steps: [
      { title: "Pick who and which sport", body: "Choose somebody from your friends, or play first and send a link." },
      { title: "Answer all five", body: "The first tap counts. The next question comes by itself." },
      { title: "See who wins", body: "More right answers wins. When that is level, the faster player does." },
    ],
    facts: [
      { icon: "history", label: "Leaving early", body: "Your answers are saved, and the duel goes on at the next question." },
      { icon: "paid", label: "Just for fun", body: "A duel pays no XP or Oz, so you can play as many as you like." },
    ],
  },
  {
    id: "daily-quiz",
    title: "DAILY QUIZ",
    tagline: "Five questions, fifteen seconds each",
    subtitle: "// SAME QUIZ FOR EVERYONE",
    purpose: "Today’s five questions for your sport, the same for every player. Answer fast for bonus XP.",
    icon: "quiz",
    accent: "cyan",
    stats: [
      { icon: "quiz", label: "5 QUESTIONS", sub: "one quiz a day", accent: "cyan" },
      { icon: "timer", label: "15 SECONDS", sub: "per question", accent: "warning" },
      { icon: "workspace_premium", label: "SPEED BONUS", sub: "answer within 5s", accent: "gold" },
    ],
    steps: [
      { title: "Tap an answer", body: "Tapping an option locks it in. The clock is the commitment, so there is no confirm step." },
      { title: "Beat the clock", body: "A question still open when time runs out counts as a miss." },
      { title: "Share your run", body: "Your result shares as a row of squares, with no answers given away." },
    ],
    facts: [
      { icon: "timer", label: "Daily refresh", body: "A new quiz unlocks at midnight." },
      { icon: "history", label: "Leaving early", body: "Answers so far are saved; the question on screen counts as a miss." },
    ],
  },
  {
    id: "quiz-paths",
    title: "QUIZ PATHS",
    tagline: "Four paths of fifty sets",
    subtitle: "// EASY · MEDIUM · HARD · WORLD",
    purpose: "Climb a sport’s four difficulty paths, ten questions a set. Clear a set to unlock the next.",
    icon: "format_list_numbered",
    accent: "violet",
    stats: [
      { icon: "format_list_numbered", label: "50 SETS", sub: "per path", accent: "violet" },
      { icon: "quiz", label: "10 QUESTIONS", sub: "per set", accent: "cyan" },
      { icon: "star", label: "3 STARS", sub: "per set", accent: "gold" },
    ],
    steps: [
      { title: "Pick a path", body: "Easy, Medium, Hard or World. Each colour is a difficulty." },
      { title: "Tap your answer", body: "The first tap counts. The next question comes by itself, or tap anywhere to go on." },
      { title: "Earn stars", body: "One star for any correct answer, two for 7/10, three for a perfect 10." },
    ],
    facts: [
      { icon: "paid", label: "Replays", body: "First plays are free; a replay costs 25 Oz." },
      { icon: "workspace_premium", label: "Rewards", body: "New stars earn Oz, and beating your best banks more XP." },
    ],
  },
  {
    id: "guess-player",
    title: "GUESS THE PLAYER",
    tagline: "Name the player from their career route",
    subtitle: "// SIX CLUES · SIX GUESSES",
    purpose: "Each wrong guess reveals the next club on the mystery player’s career route. Solve it sooner for more XP.",
    icon: "person_search",
    accent: "pink",
    stats: [
      { icon: "flag", label: "6 CLUES", sub: "career stops", accent: "pink" },
      { icon: "favorite", label: "6 GUESSES", sub: "per day", accent: "danger" },
      { icon: "paid", label: "HINTS", sub: "25 Oz each", accent: "gold" },
    ],
    steps: [
      { title: "Read the route", body: "The first club is shown. Search for a player who fits it." },
      { title: "Every miss reveals more", body: "A wrong guess opens the next career stop." },
      { title: "Use a hint", body: "Spend Oz to reveal the position or nationality. Hints don’t use a guess." },
    ],
    facts: [
      { icon: "history", label: "Last 30 days", body: "Past mysteries stay in your log." },
      { icon: "workspace_premium", label: "Scoring", body: "Earlier solves score more XP." },
    ],
  },
  {
    id: "who-are-ya",
    title: "WHO ARE YA?",
    tagline: "Eight guesses to name the mystery player",
    subtitle: "// CLUES IN COLOUR",
    purpose: "A famous player hides behind a blurred photo. Every guess gives you clues and clears the picture.",
    icon: "psychology",
    accent: "orange",
    stats: [
      { icon: "favorite", label: "8 GUESSES", sub: "per day", accent: "orange" },
      { icon: "check", label: "GREEN", sub: "a match", accent: "success" },
      { icon: "lightbulb", label: "GOLD", sub: "close", accent: "gold" },
    ],
    steps: [
      { title: "Guess any player", body: "Search by name, club or country. It doesn’t have to be right: every guess gives clues." },
      { title: "Read the tiles", body: "Green is a match, gold is close, grey is no match. Arrows say if the mystery player is older, taller or wears a higher number." },
      { title: "Narrow it down", body: "The row under the photo adds up everything you know so far." },
    ],
    facts: [
      { icon: "public", label: "Close means", body: "Same continent, league or conference, a similar position, or a number within two." },
    ],
  },
  {
    id: "higher-lower",
    title: "HIGHER OR LOWER",
    tagline: "Is the next player rated higher or lower?",
    subtitle: "// STATOZ CARD RATINGS",
    purpose: "Call whether the next player’s StatOz card rating is higher or lower than the last.",
    icon: "trending_up",
    accent: "lime",
    stats: [
      { icon: "trending_up", label: "10 CALLS", sub: "daily chain", accent: "lime" },
      { icon: "all_inclusive", label: "ENDLESS", sub: "until a miss", accent: "cyan" },
      { icon: "workspace_premium", label: "+XP", sub: "per right call", accent: "gold" },
    ],
    steps: [
      { title: "Compare the cards", body: "The left card shows its rating; the right one is hidden." },
      { title: "Make the call", body: "Tap Higher or Lower, or use the up and down arrow keys." },
      { title: "Daily or Endless", body: "The daily chain is the same for everyone. Endless runs until your first wrong call." },
    ],
    facts: [{ icon: "star", label: "Perfect day", body: "All ten right earns a bonus." }],
  },
  {
    id: "football-grid",
    title: "FOOTBALL GRID",
    tagline: "Name a player for both clubs",
    subtitle: "// 3X3 DAILY · VERSUS",
    purpose: "Fill each cell with a player who played for both its row club and its column club.",
    icon: "grid_on",
    accent: "violet",
    stats: [
      { icon: "grid_view", label: "9 CELLS", sub: "3x3 grid", accent: "violet" },
      { icon: "favorite", label: "9 GUESSES", sub: "right or wrong", accent: "danger" },
      { icon: "groups", label: "VERSUS", sub: "CPU or a friend", accent: "cyan" },
    ],
    steps: [
      { title: "Pick a cell", body: "Each cell sits where two clubs meet." },
      { title: "Name a player", body: "Search for someone who played for both clubs. Every guess counts." },
      { title: "Play versus", body: "Claim three cells in a row against the CPU or a friend; a miss passes the turn." },
    ],
    facts: [{ icon: "history", label: "Finish early", body: "Finish now scores the grid as it stands." }],
  },
  {
    id: "connections",
    title: "CONNECTIONS",
    tagline: "Sixteen players, four hidden clubs",
    subtitle: "// FIND THE FOUR GROUPS",
    purpose: "Sort sixteen players into four groups of four who played for the same club.",
    icon: "call_split",
    accent: "gold",
    stats: [
      { icon: "groups", label: "4 GROUPS", sub: "of four players", accent: "gold" },
      { icon: "favorite", label: "4 MISTAKES", sub: "then it ends", accent: "danger" },
      { icon: "timer", label: "DAILY", sub: "new puzzle tomorrow", accent: "cyan" },
    ],
    steps: [
      { title: "Pick four", body: "Select four players you think share a club, then submit." },
      { title: "Read the response", body: "A right four becomes its club’s bar. “One away” means three of the four belong together." },
      { title: "Shuffle when stuck", body: "A fresh order can show a pattern you missed." },
    ],
    facts: [{ icon: "star", label: "Colour order", body: "Gold is the easiest club, violet the hardest." }],
  },
];
