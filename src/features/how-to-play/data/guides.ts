import { fantasyEntryFee } from "@/domain/fantasy/rules";

import type { Guide, GuideGroup } from "../types";

/**
 * Every guide, in the order the hub shows them. A guide is three steps with a
 * picture each and at most one rule under them. The games teach the rest.
 */
export const guides: readonly Guide[] = [
  { id: "predict", group: "Play", title: "Predictions", icon: "flash_on", about: "Answer a few questions on a match before it starts and earn XP for each right answer.", steps: ["Answer a few questions on a match", "Put 2× on your surest answer", "Open the result and earn XP"], note: "You can change your answers until the match starts.", go: { label: "Predict a match", href: "/" } },
  // The steps of this one are on its button: it is a pick to try.
  { id: "pick", group: "Play", title: "Picks", icon: "show_chart", about: "Put coins on what you think will happen. The less likely it is, the more it pays.", steps: [], note: "A lower % pays more. If the match is called off, your coins come back.", go: { label: "Make a pick", href: "/picks" } },
  { id: "fantasy", group: "Play", title: "Fantasy teams", icon: "groups", about: "Pick 11 players from one football match and win coins on what they do in it.", steps: ["Pick 11 players from one match", "Your captain scores double", "The top three win coins"], note: `${fantasyEntryFee} coins to enter. Change your team until the match starts.`, go: { label: "Find a match", href: "/" } },
  { id: "duels", group: "Play", title: "Duels", icon: "swap_horiz", about: "Play a friend at any quiz or any match. The better score wins.", steps: ["Choose a friend", "Choose a quiz or a match", "The better score wins"], note: "Duels are free. A win gives you 10 XP.", go: { label: "Duel a friend", href: "/friends" } },

  { id: "daily-quiz", group: "Quizzes", title: "Daily Quiz", icon: "quiz", about: "Five questions a day, the same for everybody, with 15 seconds for each.", steps: ["Answer five questions", "You have 15 seconds for each", "Be quick for more XP"], note: "It is the same quiz for everybody, and there is a new one every day.", go: { label: "Play today's quiz", format: "daily-quiz" } },
  { id: "quiz-paths", group: "Quizzes", title: "Knowledge Arena", icon: "emoji_events", about: "Four paths of fifty sets, ten questions in each. Win stars and the coins that come with them.", steps: ["Choose your path", "Answer ten questions", "Win stars, and coins with them"], note: "7 right is two stars, and all 10 is three. Playing a set again costs 25 coins.", go: { label: "Enter the arena", format: "quiz-paths" } },
  { id: "guess-player", group: "Quizzes", title: "Guess the Player", icon: "person_search", about: "Name the player from the clubs they played for, in six guesses.", steps: ["Look at where they played", "A wrong guess shows the next club", "Name them in six guesses"], note: "Stuck? A hint costs 25 coins.", go: { label: "Guess today's player", format: "guess-player" } },
  { id: "who-are-ya", group: "Quizzes", title: "Who Are Ya?", icon: "psychology", about: "A player hides behind a blurred photo. Every guess gives you clues.", steps: ["Guess any player", "Green is right, gold is close", "The photo clears with every guess"], note: "You have eight guesses.", go: { label: "Guess today's player", format: "who-are-ya" } },
  { id: "higher-lower", group: "Quizzes", title: "Higher or Lower", icon: "trending_up", about: "Is the next player rated higher or lower than the last one?", steps: ["Look at the player's rating", "Is the next one higher or lower?", "Get all ten for a bonus"], note: "Want more? Endless goes on until your first miss.", go: { label: "Play today's ten", format: "higher-lower" } },
  { id: "football-grid", group: "Quizzes", title: "The Grid", icon: "grid_on", about: "Fill nine squares with players who played for both clubs.", steps: ["Choose a square", "Name a player of both clubs", "Nine guesses for nine squares"], note: "You can also play three in a row against a friend.", go: { label: "Play today's grid", format: "grid" } },
  { id: "connections", group: "Quizzes", title: "Connections", icon: "call_split", about: "Match sixteen players to their four clubs.", steps: ["Tap the four players of a club", "Stuck? Reveal a club, twice at most", "Finish all four clubs"], note: "A wrong four costs one of your four lives. A revealed club earns no XP.", go: { label: "Play today's sixteen", format: "connections" } },
  { id: "football-bingo", group: "Quizzes", title: "Bingo", icon: "grid_view", about: "Put each player on the square where two of their clubs meet.", steps: ["Look at the player", "Tap where two of their clubs meet", "Fill all nine with five lives"], note: "Out of lives? One more costs 25 coins.", go: { label: "Play today's Bingo", format: "bingo" } },

  { id: "coins", group: "You", title: "Coins", icon: "paid", about: "How to win coins on StatOz, and what to spend them on.", steps: ["Win them with picks and fantasy teams", "Get more for 7 days in a row, or a friend who joins", "Spend them on how you look"], go: { label: "Go to the Shop", href: "/shop" } },
  { id: "streaks", group: "You", title: "Streaks", icon: "local_fire_department", about: "Play something every day. Days in a row pay coins.", steps: ["Play anything once a day", "7 days in a row pays 250", "25 days pays 750"], note: "Miss a day and it starts again.", go: { label: "See your streak", href: "/streaks" } },
  { id: "levels", group: "You", title: "Medals and levels", icon: "military_tech", about: "Medals rise from bronze to platinum. Levels give you frames nobody can buy.", steps: ["Every medal starts bronze", "Keep going and the next metal rises", "Levels give you frames nobody can buy"], go: { label: "See your medals", href: "/profile/medals" } },
];

export const guidesIn = (group: GuideGroup) => guides.filter((guide) => guide.group === group);

/** The guide of an address, or nothing when it names none. */
export const guideFor = (id: string): Guide | undefined => guides.find((guide) => guide.id === id);

/** The one after it, round and round. */
export const guideAfter = ({ id }: Guide): Guide => guides[(guides.findIndex((guide) => guide.id === id) + 1) % guides.length];
